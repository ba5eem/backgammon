import { analyze, type AnalysisRequest } from '../engine/EngineClient';
import {
  legalTurns,
  otherSide,
  type Board,
  type Move,
  type Side,
} from '../game/rules';
import { type MatchState } from '../game/match';
import { chooseProfileBoard, pilotStrength, turnDraw } from './policy';
import { profileEquityWeight } from './profiles';
import { getRosterOpponent } from './roster';
import { applyAction, type GameState, type MovingGame } from '../game/state';

export type OpponentDecision = { steps: readonly Move[]; fallback: boolean };

export function toSageBoard(board: Board, side: Side): number[] {
  // Sage expects the side to move to have positive checkers and move toward 1.
  const points =
    side === 'player'
      ? board.points
      : [...board.points].reverse().map(point => -point || 0);
  return [board.bar[otherSide(side)], ...points, board.bar[side]];
}

export async function chooseOpponentTurn(
  state: MovingGame,
  match?: MatchState,
): Promise<OpponentDecision> {
  const turns = legalTurns(state.board, state.side, state.dice);
  if (turns.length === 1) return { steps: turns[0].steps, fallback: false };

  const [die1, die2] = state.dice;
  try {
    const result = await analyze({
      id: `turn-${state.turn}`,
      kind: 'checker',
      ...enginePosition(state.board, state.side, match),
      die1,
      die2,
      ply: 1,
    });
    if (result.kind === 'checker') {
      const candidates = new Map<string, Move[]>();
      for (const turn of turns) {
        const key = toSageBoard(turn.board, state.side).join(',');
        if (!candidates.has(key)) candidates.set(key, turn.steps);
      }
      const rankedMoves = result.analysis.moves.filter(
        ranked =>
          Number.isFinite(ranked.equity) &&
          candidates.has(ranked.board.join(',')),
      );
      const profile = getRosterOpponent(match?.profileId);
      const selected =
        profile && match
          ? chooseProfileBoard(
              toSageBoard(state.board, state.side),
              rankedMoves,
              profile.weights,
              match.strength ?? pilotStrength,
              turnDraw(match.id, match.gameNumber, state.turn),
              profileEquityWeight,
            )
          : rankedMoves[0]?.board;
      const steps = selected && candidates.get(selected.join(','));
      if (steps) return { steps, fallback: false };
    }
  } catch {
    // Keep play moving even when the engine is unavailable or exceeds its budget.
  }
  return { steps: turns[0].steps, fallback: true };
}

export function commitOpponentTurn(
  current: GameState,
  requested: MovingGame,
  decision: OpponentDecision,
): GameState {
  if (
    current !== requested ||
    current.side !== 'opponent' ||
    current.steps.length > 0
  ) {
    return current;
  }
  const legal = legalTurns(current.board, current.side, current.dice).find(
    ({ steps }) =>
      steps.length === decision.steps.length &&
      steps.every(({ from, to, die }, index) => {
        const proposed = decision.steps[index];
        return (
          from === proposed.from && to === proposed.to && die === proposed.die
        );
      }),
  );
  if (!legal) return current;
  return applyAction(
    { ...current, board: legal.board, steps: legal.steps },
    { type: 'confirm' },
  );
}

export function enginePosition(board: Board, side: Side, match?: MatchState) {
  const owner = match?.cube.owner;
  return {
    board: toSageBoard(board, side),
    cubeValue: match?.cube.value ?? 1,
    cubeOwner: !owner ? 0 : owner === side ? 1 : 2,
    away1: match ? match.target - match.score[side] : 1,
    away2: match ? match.target - match.score[otherSide(side)] : 1,
    isCrawford: match?.crawford === 'active',
  };
}

export async function chooseOpponentCube(
  match: MatchState,
  offerer: Side,
): Promise<{ double: boolean; take: boolean }> {
  const request: AnalysisRequest = {
    ...enginePosition(match.game.board, offerer, match),
    id: `cube-${match.gameNumber}-${match.game.turn}-${offerer}`,
    kind: 'cube',
    ply: 1,
  };
  try {
    const result = await analyze(request);
    if (
      result.kind === 'cube' &&
      typeof result.analysis.should_double === 'boolean' &&
      typeof result.analysis.should_take === 'boolean'
    ) {
      return {
        double: result.analysis.should_double,
        take: result.analysis.should_take,
      };
    }
  } catch {
    // Keep an uncubed turn legal and avoid forfeiting on engine failure.
  }
  return { double: false, take: true };
}
