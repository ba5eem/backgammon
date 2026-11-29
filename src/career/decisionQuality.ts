import { analyze, type AnalysisRequest } from '../engine/EngineClient';
import { type Roll } from '../game/dice';
import {
  canOfferDouble,
  type MatchAction,
  type MatchState,
} from '../game/match';
import { legalTurns, type Board, type Move } from '../game/rules';
import { enginePosition, toSageBoard } from '../opponents/baseline';

const reference = 'Open Sage 2.1.20261122 · 1-ply';

type ReviewPosition = {
  board: Board;
  dice?: Roll;
  score: MatchState['score'];
  cubeValue: number;
};

type DecisionContext = {
  id: string;
  gameNumber: number;
  turn: number;
  position: ReviewPosition;
};

type CubeChoice = 'Double' | 'No double' | 'Take' | 'Pass';

export type PreparedDecision = DecisionContext &
  (
    | {
        kind: 'checker';
        request: Extract<AnalysisRequest, { kind: 'checker' }>;
        action: string;
        playedBoard: number[];
      }
    | {
        kind: 'cube';
        request: Extract<AnalysisRequest, { kind: 'cube' }>;
        action: CubeChoice;
      }
  );

export type ReviewDecision = DecisionContext & {
  kind: 'checker' | 'cube';
  action: string;
  alternative: string;
  equityLoss: number;
  reference: string;
};

function formatSteps(steps: readonly Move[]): string {
  return steps.map(({ from, to }) => `${from}/${to}`).join(' ');
}

function context(
  match: MatchState,
  kind: PreparedDecision['kind'],
  board: Board,
  dice?: Roll,
): DecisionContext {
  const { gameNumber, score, cube } = match;
  const { turn } = match.game;
  return {
    id: `${match.id}:${gameNumber}:${turn}:${kind}`,
    gameNumber,
    turn,
    position: { board, ...(dice && { dice }), score, cubeValue: cube.value },
  };
}

export function prepareDecision(
  match: MatchState,
  action: MatchAction,
  next: MatchState,
): PreparedDecision | undefined {
  if (match === next || match.id !== next.id || match.result) return;

  const { game } = match;
  if (
    action.type === 'game' &&
    action.action.type === 'confirm' &&
    game.phase === 'move' &&
    game.side === 'player' &&
    next.game.phase !== 'move' &&
    game.steps.length > 0
  ) {
    const {
      beforeTurn,
      dice: [die1, die2],
    } = game;
    const decision = context(match, 'checker', beforeTurn, game.dice);
    return {
      ...decision,
      kind: 'checker',
      action: formatSteps(game.steps),
      playedBoard: toSageBoard(game.board, 'player'),
      request: {
        ...enginePosition(beforeTurn, 'player', match),
        id: decision.id,
        kind: 'checker',
        ply: 1,
        die1,
        die2,
      },
    };
  }

  let choice: CubeChoice;
  if (
    (action.type === 'take' || action.type === 'drop') &&
    action.side === 'player' &&
    match.offerBy === 'opponent' &&
    !next.offerBy
  ) {
    choice = action.type === 'take' ? 'Take' : 'Pass';
  } else if (canOfferDouble(match, 'player')) {
    if (
      action.type === 'offer' &&
      action.side === 'player' &&
      next.offerBy === 'player'
    ) {
      choice = 'Double';
    } else if (
      action.type === 'game' &&
      action.action.type === 'roll' &&
      next.game.phase === 'move'
    ) {
      choice = 'No double';
    } else {
      return;
    }
  } else {
    return;
  }

  const decision = context(match, 'cube', game.board);
  return {
    ...decision,
    kind: 'cube',
    action: choice,
    request: {
      ...enginePosition(game.board, match.offerBy ?? 'player', match),
      id: decision.id,
      kind: 'cube',
      ply: 1,
    },
  };
}

function reviewed(
  decision: PreparedDecision,
  alternative: string,
  equityLoss: number,
): ReviewDecision | undefined {
  if (!Number.isFinite(equityLoss)) return;
  const { id, kind, action, gameNumber, turn, position } = decision;
  return {
    id,
    kind,
    action,
    alternative,
    equityLoss,
    gameNumber,
    turn,
    position,
    reference,
  };
}

export async function analyzePreparedDecision(
  decision: PreparedDecision,
  options?: { retryEngineErrors?: boolean },
): Promise<ReviewDecision | undefined> {
  try {
    if (decision.kind === 'checker') {
      const { board, dice } = decision.position;
      if (!dice) return;

      const candidates = new Map<string, Move[]>();
      for (const turn of legalTurns(board, 'player', dice)) {
        const key = toSageBoard(turn.board, 'player').join(',');
        if (!candidates.has(key)) candidates.set(key, turn.steps);
      }
      const playedKey = decision.playedBoard.join(',');
      if (candidates.size < 2 || !candidates.has(playedKey)) return;

      const result = await analyze(decision.request);
      if (result.kind !== 'checker') return;

      let played: number | undefined;
      let best: { equity: number; steps: Move[] } | undefined;
      for (const move of result.analysis.moves) {
        const key = move.board.join(',');
        const steps = candidates.get(key);
        if (!steps || !Number.isFinite(move.equity)) continue;
        candidates.delete(key);
        if (key === playedKey) played = move.equity;
        if (!best || move.equity > best.equity) {
          best = { equity: move.equity, steps };
        }
      }
      if (candidates.size > 0 || played === undefined || !best) return;
      const loss = Math.max(0, best.equity - played);
      return reviewed(
        decision,
        loss > 0 ? formatSteps(best.steps) : decision.action,
        loss,
      );
    }

    const result = await analyze(decision.request);
    if (result.kind !== 'cube') return;
    const {
      equity_nd: noDouble,
      equity_dt: take,
      equity_dp: pass,
    } = result.analysis;
    if (!validEquity(take) || !validEquity(pass)) return;

    if (decision.action === 'Take' || decision.action === 'Pass') {
      // Sage reports from the offerer's perspective. The defender minimizes it.
      const played = decision.action === 'Take' ? take : pass;
      const best = Math.min(take, pass);
      const alternative =
        played === best ? decision.action : take < pass ? 'Take' : 'Pass';
      return reviewed(decision, alternative, played - best);
    }
    if (!validEquity(noDouble)) return;

    const double = Math.min(take, pass);
    const played = decision.action === 'Double' ? double : noDouble;
    const best = Math.max(double, noDouble);
    const alternative =
      played === best
        ? decision.action
        : double > noDouble
        ? 'Double'
        : 'No double';
    return reviewed(decision, alternative, best - played);
  } catch (error) {
    if (options?.retryEngineErrors) throw error;
    // Missing or failed evaluations are excluded from quality statistics.
    return undefined;
  }
}

function validEquity(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export async function analyzeDecision(
  match: MatchState,
  action: MatchAction,
  next: MatchState,
): Promise<ReviewDecision | undefined> {
  const prepared = prepareDecision(match, action, next);
  return prepared ? analyzePreparedDecision(prepared) : undefined;
}
