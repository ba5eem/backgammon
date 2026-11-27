import { canOfferDouble, type MatchState } from './match';
import { otherSide, type Move, type Side } from './rules';
import { applyAction, legalContinuations, type GameState } from './state';

export type GuaranteedSingle = Readonly<{ winner: Side; points: number }>;

export function guaranteedSingleGame(
  match: MatchState,
): GuaranteedSingle | null {
  const { game, result, offerBy, manualDice, cube } = match;
  if (
    result ||
    offerBy ||
    manualDice ||
    (game.phase !== 'roll' && game.phase !== 'move') ||
    (game.phase === 'move' && game.steps.length > 0)
  ) {
    return null;
  }

  const { board } = game;
  const { bar, off } = board;
  if (bar.player || bar.opponent || !off.player || !off.opponent) return null;

  const sides = [game.side, otherSide(game.side)] as const;
  // Check each side's next pre-roll opportunity, even if dice are already out.
  const canStillDouble = sides.some(side =>
    canOfferDouble(
      { ...match, game: { phase: 'roll', turn: game.turn, board, side } },
      side,
    ),
  );
  if (canStillDouble) return null;

  const pips = { player: 0, opponent: 0 };
  for (const [index, count] of board.points.entries()) {
    if (count < 0) {
      pips.opponent -= count * (24 - index);
    } else if (count > 0) {
      // Neither side can hit in a race once every player checker is past
      // every opponent checker. Movement will only increase this separation.
      if (pips.opponent > 0) return null;
      pips.player += count * (index + 1);
    }
  }

  for (const winner of sides) {
    const loser = otherSide(winner);
    // In a pure race every non-finishing turn can spend at least two dice,
    // each removing at least one pip. Even 6–6 cannot remove over 24 pips
    // or four checkers. Compare the bounds in plies to account for turn order.
    const latestWin =
      Math.ceil(pips[winner] / 2) * 2 - Number(game.side === winner);
    const earliestLoss =
      Math.max(Math.ceil(pips[loser] / 24), Math.ceil((15 - off[loser]) / 4)) *
        2 -
      Number(game.side === loser);
    if (latestWin < earliestLoss) return { winner, points: cube.value };
  }
  return null;
}

export function forcedCheckerTurn(
  game: GameState,
): readonly Move[] | undefined {
  if (game.phase !== 'move') return undefined;

  let draft = game;
  const steps: Move[] = [];
  while (true) {
    const options = legalContinuations(draft);
    if (options.length === 0) return steps;
    if (options.length > 1) return undefined;
    const step = options[0];
    const next = applyAction(draft, { type: 'move', ...step });
    if (next.phase !== 'move' || next === draft) return undefined;
    steps.push(step);
    draft = next;
  }
}
