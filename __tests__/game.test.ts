import { rollDice } from '../src/game/dice';
import { legalTurns, type Board } from '../src/game/rules';
import { applyAction, createGame, legalContinuations } from '../src/game/state';

function position(
  occupied: Record<number, number>,
  bar = { player: 0, opponent: 0 },
): Board {
  const points = Array.from({ length: 24 }, (_, i) => occupied[i + 1] ?? 0);
  return {
    points,
    bar,
    off: {
      player: 15 - bar.player - points.reduce((n, p) => n + Math.max(p, 0), 0),
      opponent:
        15 - bar.opponent - points.reduce((n, p) => n - Math.min(p, 0), 0),
    },
  };
}

test('rolls two local dice and resolves an opening tie before using both dice', () => {
  const values = [0, 0.999999];
  expect(rollDice(() => values.shift()!)).toEqual([1, 6]);
  const initial = createGame();
  expect(applyAction(initial, { type: 'roll', dice: [4, 4] })).toBe(initial);
  expect(applyAction(initial, { type: 'roll', dice: [0, 6] as never })).toBe(
    initial,
  );
  expect(applyAction(initial, { type: 'roll', dice: [3, 6] })).toMatchObject({
    phase: 'move',
    side: 'opponent',
    dice: [3, 6],
  });
  expect(applyAction(initial, { type: 'roll', dice: [6, 3] })).toMatchObject({
    phase: 'move',
    side: 'player',
  });
});

test('requires bar reentry, rejects a blocked point, and restores a hit on undo', () => {
  const board = position(
    { 8: -2, 10: 1, 22: -2, 23: -2, 24: -1 },
    { player: 1, opponent: 0 },
  );
  const state = { ...createGame(board), side: 'player' as const };
  const rolled = applyAction(state, { type: 'roll', dice: [2, 1] });
  expect(legalContinuations(rolled)).toEqual([{ from: 'bar', to: 24, die: 1 }]);
  expect(applyAction(rolled, { type: 'move', from: 10, to: 8 })).toBe(rolled);
  expect(applyAction(rolled, { type: 'confirm' })).toBe(rolled);
  const hit = applyAction(rolled, { type: 'move', from: 'bar', to: 24 });
  expect(hit.board.bar).toEqual({ player: 0, opponent: 1 });
  expect(hit.board.points[23]).toBe(1);
  expect(applyAction(hit, { type: 'undo' })).toMatchObject({
    board,
    steps: [],
    dice: [2, 1],
  });
});

test('filters out a move that spends one die when the other order can use both', () => {
  const board = position({ 4: -2, 6: 1 });
  expect(legalTurns(board, 'player', [2, 1]).map(turn => turn.steps)).toEqual([
    [
      { from: 6, to: 5, die: 1 },
      { from: 5, to: 3, die: 2 },
    ],
  ]);
});

test('requires the higher die when either die can be played alone', () => {
  const board = position({ 3: -2, 5: 1 });
  expect(legalTurns(board, 'player', [1, 2]).map(turn => turn.steps)).toEqual([
    [
      { from: 5, to: 4, die: 1 },
      { from: 4, to: 2, die: 2 },
    ],
  ]);
  const blocked = position({ 2: -2, 5: 1 });
  expect(legalTurns(blocked, 'player', [1, 2]).map(turn => turn.steps)).toEqual(
    [[{ from: 5, to: 3, die: 2 }]],
  );
});

test('plays up to four dice on doubles and consumes each step once', () => {
  const turns = legalTurns(position({ 20: 1, 24: -1 }), 'player', [3, 3]);
  expect(turns.map(turn => turn.steps.map(step => step.to))).toEqual([
    [17, 14, 11, 8],
  ]);
});

test('a blocked player can pass without changing the board or rerolling', () => {
  const board = position({ 23: -2, 24: -2 }, { player: 1, opponent: 0 });
  const rolled = applyAction(createGame(board), { type: 'roll', dice: [2, 1] });
  expect(legalContinuations(rolled)).toEqual([]);
  expect(applyAction(rolled, { type: 'roll', dice: [6, 6] })).toBe(rolled);
  expect(applyAction(rolled, { type: 'confirm' })).toMatchObject({
    board,
    side: 'opponent',
    phase: 'roll',
    turn: 1,
  });
});

test('bears off exactly or from the farthest checker when using an oversized die', () => {
  const board = position({ 1: 1, 3: 1, 24: -1 });
  const rolled = applyAction(createGame(board), { type: 'roll', dice: [6, 3] });
  expect(legalContinuations(rolled)).toEqual([
    { from: 3, to: 'off', die: 6 },
    { from: 3, to: 'off', die: 3 },
  ]);
  expect(applyAction(rolled, { type: 'move', from: 1, to: 'off' })).toBe(
    rolled,
  );
  const oneLeft = applyAction(rolled, { type: 'move', from: 3, to: 'off' });
  const draft = applyAction(oneLeft, { type: 'move', from: 1, to: 'off' });
  expect(draft.phase).toBe('move');
  expect(applyAction(draft, { type: 'confirm' })).toMatchObject({
    phase: 'finished',
    winner: 'player',
    board: { off: { player: 15 } },
  });
});

test('the opponent reenters and bears off in the opposite direction', () => {
  const board = position({ 22: -1, 4: 1 }, { player: 0, opponent: 1 });
  expect(legalTurns(board, 'opponent', [6, 3]).map(turn => turn.steps)).toEqual(
    [
      [
        { from: 'bar', to: 6, die: 6 },
        { from: 6, to: 9, die: 3 },
      ],
      [
        { from: 'bar', to: 3, die: 3 },
        { from: 3, to: 9, die: 6 },
      ],
    ],
  );
  expect(
    legalTurns(position({ 22: -1, 4: 1 }), 'opponent', [6, 3])[0].steps,
  ).toEqual([{ from: 22, to: 'off', die: 6 }]);
});
