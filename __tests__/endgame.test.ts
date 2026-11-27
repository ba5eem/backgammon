import { forcedCheckerTurn, guaranteedSingleGame } from '../src/game/endgame';
import { applyMatch, createMatch, type MatchState } from '../src/game/match';
import { legalTurns, type Side } from '../src/game/rules';
import { type Die, type Roll } from '../src/game/dice';

function race(
  player: [point: number, count: number],
  opponent: [point: number, count: number],
  side: Side = 'player',
): MatchState {
  const points = Array<number>(24).fill(0);
  points[player[0] - 1] = player[1];
  points[opponent[0] - 1] = -opponent[1];
  return {
    ...createMatch('race', 1),
    game: {
      phase: 'roll',
      side,
      turn: 3,
      board: {
        points,
        bar: { player: 0, opponent: 0 },
        off: { player: 15 - player[1], opponent: 15 - opponent[1] },
      },
    },
  };
}

test('certifies the same single against all 36 valid rolls and legal continuations', () => {
  const pending = race([1, 2], [20, 6]);
  expect(guaranteedSingleGame(pending)).toEqual({
    winner: 'player',
    points: 1,
  });
  const dice = [1, 2, 3, 4, 5, 6] as const;
  for (const first of dice) {
    for (const second of dice) {
      const roll: Roll = [first, second];
      for (const move of legalTurns(pending.game.board, 'player', roll)) {
        let match = applyMatch(pending, {
          type: 'game',
          action: { type: 'roll', dice: roll },
        });
        for (const step of move.steps) {
          match = applyMatch(match, {
            type: 'game',
            action: { ...step, type: 'move' },
          });
        }
        match = applyMatch(match, {
          type: 'game',
          action: { type: 'confirm' },
        });
        expect(match.result).toEqual({
          winner: 'player',
          reason: 'single',
          points: 1,
        });
      }
    }
  }
});

test.each(['player', 'opponent'] as const)(
  'uses the %s turn order to resolve equal strict race bounds at the existing stake',
  side => {
    const position = {
      ...race([1, 1], [24, 1], side),
      target: 5 as const,
      score: { player: 1, opponent: 1 },
      cube: { value: 4, owner: 'player' as const },
    };
    expect(guaranteedSingleGame(position)).toEqual({ winner: side, points: 4 });
    expect(position.score).toEqual({ player: 1, opponent: 1 });
  },
);

test('declines early completion for a live or offered cube, potential gammons, an uncertain race and contact', () => {
  const raceAhead = race([1, 2], [20, 6]);
  expect(guaranteedSingleGame({ ...raceAhead, target: 5 })).toBeNull();
  expect(
    guaranteedSingleGame({ ...raceAhead, target: 5, offerBy: 'opponent' }),
  ).toBeNull();
  expect(guaranteedSingleGame({ ...raceAhead, manualDice: true })).toBeNull();
  expect(guaranteedSingleGame(race([1, 2], [20, 15]))).toBeNull();
  expect(guaranteedSingleGame(race([6, 8], [19, 8]))).toBeNull();
  expect(guaranteedSingleGame(race([23, 1], [20, 6]))).toBeNull();
  expect(
    guaranteedSingleGame({ ...raceAhead, target: 5, crawford: 'active' }),
  ).toEqual({ winner: 'player', points: 1 });
});

test('only describes a checker turn as forced when each remaining step allows no choice', () => {
  function rolled(position: MatchState, first: Die, second: Die) {
    return applyMatch(position, {
      type: 'game',
      action: { type: 'roll', dice: [first, second] },
    });
  }
  const forced = rolled(race([1, 2], [24, 6]), 2, 2);
  expect(forcedCheckerTurn(forced.game)).toEqual([
    { from: 1, to: 'off', die: 2 },
    { from: 1, to: 'off', die: 2 },
  ]);
  const choice = rolled(race([6, 2], [24, 6]), 1, 2);
  expect(forcedCheckerTurn(choice.game)).toBeUndefined();
  expect(forcedCheckerTurn(race([1, 2], [24, 6]).game)).toBeUndefined();
});
