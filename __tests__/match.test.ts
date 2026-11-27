import {
  applyMatch,
  canOfferDouble,
  createMatch,
  type MatchState,
} from '../src/game/match';
import { startingBoard, type Side } from '../src/game/rules';

function preRoll(side: Side = 'player', target: 1 | 3 | 5 | 7 = 5): MatchState {
  return {
    ...createMatch('test', target),
    game: { phase: 'roll', side, board: startingBoard(), turn: 1 },
  };
}

test('takes and transfers ownership, allowing only the owner to redouble on its pre-roll turn', () => {
  const start = preRoll();
  const offered = applyMatch(start, { type: 'offer', side: 'player' });
  expect(offered.offerBy).toBe('player');
  expect(
    applyMatch(offered, {
      type: 'game',
      action: { type: 'roll', dice: [3, 2] },
    }),
  ).toBe(offered);
  expect(applyMatch(offered, { type: 'take', side: 'player' })).toBe(offered);
  const taken = applyMatch(offered, { type: 'take', side: 'opponent' });
  expect(taken.cube).toEqual({ value: 2, owner: 'opponent' });
  expect(taken.game).toBe(start.game);
  expect(canOfferDouble(taken, 'player')).toBe(false);
  const next = { ...taken, game: preRoll('opponent').game };
  const redouble = applyMatch(next, { type: 'offer', side: 'opponent' });
  expect(applyMatch(redouble, { type: 'take', side: 'player' }).cube).toEqual({
    value: 4,
    owner: 'player',
  });
});

test('dropping a redouble scores the old stake once', () => {
  const start = {
    ...preRoll('opponent'),
    cube: { value: 2, owner: 'opponent' as const },
    score: { player: 1, opponent: 2 },
  };
  const offer = applyMatch(start, { type: 'offer', side: 'opponent' });
  const dropped = applyMatch(offer, { type: 'drop', side: 'player' });
  expect(dropped.score).toEqual({ player: 1, opponent: 4 });
  expect(dropped.result).toEqual({
    winner: 'opponent',
    points: 2,
    reason: 'drop',
  });
  expect(applyMatch(dropped, { type: 'drop', side: 'player' })).toBe(dropped);
  expect(applyMatch(dropped, { type: 'next-game' }).gameNumber).toBe(2);
});

test.each([
  [1, 0, 7, 'single', 2],
  [0, 0, 7, 'gammon', 4],
  [0, 1, 7, 'backgammon', 6],
  [0, 0, 6, 'backgammon', 6],
] as const)(
  'scores a finished game at the cube stake and multiplier',
  (off, bar, point, reason, points) => {
    const board = {
      points: Array(24).fill(0),
      bar: { player: 0, opponent: bar },
      off: { player: 14, opponent: off },
    };
    board.points[0] = 1;
    board.points[point - 1] = -(15 - bar - off);
    let match: MatchState = {
      ...preRoll('player', 7),
      game: { phase: 'roll', side: 'player', turn: 1, board },
      cube: { owner: 'player', value: 2 },
    };
    match = applyMatch(match, {
      type: 'game',
      action: { type: 'roll', dice: [2, 1] },
    });
    match = applyMatch(match, {
      type: 'game',
      action: { type: 'move', from: 1, to: 'off' },
    });
    match = applyMatch(match, { type: 'game', action: { type: 'confirm' } });
    expect(match.score.player).toBe(points);
    expect(match.result).toEqual({ winner: 'player', points, reason });
  },
);

test('blocks the cube in a one-point match, on the opening roll and after dice are rolled', () => {
  expect(canOfferDouble(preRoll('player', 1), 'player')).toBe(false);
  expect(canOfferDouble(createMatch('test', 5), 'player')).toBe(false);
  const rolled = applyMatch(preRoll(), {
    type: 'game',
    action: { type: 'roll', dice: [3, 2] },
  });
  expect(canOfferDouble(rolled, 'player')).toBe(false);
});

test('uses exactly one Crawford game, then restores the cube if the match continues', () => {
  const last = { ...preRoll('player', 3), score: { player: 1, opponent: 0 } };
  const firstResult = applyMatch(
    applyMatch(last, { type: 'offer', side: 'player' }),
    { type: 'drop', side: 'opponent' },
  );
  const crawford = applyMatch(firstResult, { type: 'next-game' });
  expect(crawford).toMatchObject({
    crawford: 'active',
    gameNumber: 2,
    score: { player: 2, opponent: 0 },
  });
  expect(
    canOfferDouble({ ...crawford, game: preRoll('opponent').game }, 'opponent'),
  ).toBe(false);

  const board = {
    points: Array(24).fill(0),
    bar: { player: 0, opponent: 0 },
    off: { player: 14, opponent: 14 },
  };
  board.points[0] = 1;
  board.points[23] = -1;
  let next = {
    ...crawford,
    game: { board, side: 'opponent', phase: 'roll', turn: 1 },
  } as MatchState;
  next = applyMatch(next, {
    type: 'game',
    action: { type: 'roll', dice: [1, 2] },
  });
  next = applyMatch(next, {
    type: 'game',
    action: { type: 'move', from: 24, to: 'off' },
  });
  next = applyMatch(next, { type: 'game', action: { type: 'confirm' } });
  const post = applyMatch(next, { type: 'next-game' });
  expect(post).toMatchObject({
    crawford: 'used',
    gameNumber: 3,
    score: { player: 2, opponent: 1 },
  });
  expect(
    canOfferDouble({ ...post, game: preRoll('opponent').game }, 'opponent'),
  ).toBe(true);
});

test('casual game resignation concedes the live cube and starts a fresh game', () => {
  const before = {
    ...createMatch('resignation', 5),
    cube: { value: 2, owner: 'player' as const },
  };
  const after = applyMatch(before, { type: 'resign-game', side: 'player' });
  expect(after.result).toEqual({
    winner: 'opponent',
    reason: 'resign',
    points: 2,
  });
  expect(applyMatch(after, { type: 'next-game' })).toMatchObject({
    score: { player: 0, opponent: 2 },
    result: null,
    game: { phase: 'opening' },
    cube: { value: 1, owner: null },
  });
});
