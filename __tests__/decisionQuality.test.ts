import NativeEngine from '../specs/NativeBackgammonEngine';
import {
  analyzeDecision,
  analyzePreparedDecision,
  prepareDecision,
} from '../src/career/decisionQuality';
import {
  applyMatch,
  createMatch,
  type MatchAction,
  type MatchState,
} from '../src/game/match';
import { legalTurns, startingBoard } from '../src/game/rules';
import { toSageBoard } from '../src/opponents/baseline';

jest.mock('../specs/NativeBackgammonEngine', () => ({
  __esModule: true,
  default: { analyze: jest.fn() },
}));

const native = jest.mocked(NativeEngine!.analyze);
const confirm: MatchAction = { type: 'game', action: { type: 'confirm' } };
const roll: MatchAction = {
  type: 'game',
  action: { type: 'roll', dice: [3, 1] },
};

beforeEach(() => native.mockReset());

function reply(analysis: unknown) {
  native.mockImplementation(async input => {
    const { id, kind } = JSON.parse(input);
    return JSON.stringify({ id, kind, elapsedMs: 1, analysis });
  });
}

function preRoll(side: 'player' | 'opponent'): MatchState {
  return {
    ...createMatch('test'),
    game: { phase: 'roll', board: startingBoard(), side, turn: 4 },
    score: { player: 1, opponent: 2 },
  };
}

function playOpening(moves: ReadonlyArray<readonly [number, number]>) {
  return moves.reduce(
    (match, [from, to]) =>
      applyMatch(match, { type: 'game', action: { type: 'move', from, to } }),
    applyMatch(createMatch('test'), roll),
  );
}

test('uses a fixed reference to compare a confirmed move to a legal alternative', async () => {
  const played = playOpening([
    [24, 21],
    [24, 23],
  ]);
  const best = playOpening([
    [8, 5],
    [6, 5],
  ]);
  const after = applyMatch(played, confirm);
  const playedKey = toSageBoard(played.game.board, 'player').join(',');
  const bestKey = toSageBoard(best.game.board, 'player').join(',');
  reply({
    moves: [
      { board: [], equity: 0.9 },
      ...legalTurns(startingBoard(), 'player', [3, 1]).map(turn => {
        const board = toSageBoard(turn.board, 'player');
        const key = board.join(',');
        return {
          board,
          equity: key === bestKey ? 0.3 : key === playedKey ? 0.1 : 0,
        };
      }),
    ],
  });

  const decision = await analyzeDecision(played, confirm, after);
  expect(decision).toMatchObject({
    id: 'test:1:0:checker',
    gameNumber: 1,
    turn: 0,
    kind: 'checker',
    action: '24/21 24/23',
    alternative: '8/5 6/5',
    reference: 'Open Sage 2.1.20261122 · 1-ply',
    position: {
      board: startingBoard(),
      dice: [3, 1],
      score: { player: 0, opponent: 0 },
      cubeValue: 1,
    },
  });
  expect(decision?.equityLoss).toBeCloseTo(0.2);
  expect(JSON.parse(native.mock.calls[0][0])).toMatchObject({
    kind: 'checker',
    board: toSageBoard(startingBoard(), 'player'),
    die1: 3,
    die2: 1,
    ply: 1,
  });
});

test('persists analysis input without invoking the engine and excludes partial evaluations', async () => {
  const played = playOpening([
    [8, 5],
    [6, 5],
  ]);
  const prepared = prepareDecision(
    played,
    confirm,
    applyMatch(played, confirm),
  );
  expect(prepared?.kind).toBe('checker');
  expect(native).not.toHaveBeenCalled();
  reply({
    moves: [{ board: toSageBoard(played.game.board, 'player'), equity: 0.5 }],
  });
  await expect(
    analyzePreparedDecision(JSON.parse(JSON.stringify(prepared))),
  ).resolves.toBeUndefined();
});

test('skips forced endpoints and unconfirmed drafts', async () => {
  const board = {
    points: [2, ...Array(22).fill(0), -1],
    bar: { player: 0, opponent: 0 },
    off: { player: 13, opponent: 14 },
  };
  const match: MatchState = {
    ...createMatch('test'),
    game: { phase: 'opening', turn: 0, board },
  };
  const rolled = applyMatch(match, {
    type: 'game',
    action: { type: 'roll', dice: [6, 5] },
  });
  const first = {
    type: 'game',
    action: { type: 'move', from: 1, to: 'off' },
  } as const;
  const draft = applyMatch(rolled, first);
  const played = applyMatch(draft, first);

  await expect(analyzeDecision(rolled, first, draft)).resolves.toBeUndefined();
  await expect(analyzeDecision(draft, confirm, draft)).resolves.toBeUndefined();
  await expect(
    analyzeDecision(played, confirm, applyMatch(played, confirm)),
  ).resolves.toBeUndefined();
  expect(native).not.toHaveBeenCalled();
});

test('compares no double with a double against the best response before a player roll', async () => {
  const before = preRoll('player');
  reply({ equity_nd: 0.31, equity_dt: 0.43, equity_dp: 1.0 });
  const decision = await analyzeDecision(
    before,
    roll,
    applyMatch(before, roll),
  );
  expect(decision).toMatchObject({
    kind: 'cube',
    action: 'No double',
    alternative: 'Double',
  });
  expect(decision?.equityLoss).toBeCloseTo(0.12);
  expect(JSON.parse(native.mock.calls[0][0])).toMatchObject({
    kind: 'cube',
    away1: 4,
    away2: 3,
    ply: 1,
  });
});

test('grades a player offer and records zero loss on the preferred action', async () => {
  const before = preRoll('player');
  const offer: MatchAction = { type: 'offer', side: 'player' };
  reply({ equity_nd: 0.5, equity_dt: 1.2, equity_dp: 1.0 });
  await expect(
    analyzeDecision(before, offer, applyMatch(before, offer)),
  ).resolves.toMatchObject({
    action: 'Double',
    alternative: 'Double',
    equityLoss: 0,
  });
});

test('minimizes offerer equity when grading a player cube response', async () => {
  const before: MatchState = {
    ...preRoll('opponent'),
    cube: { value: 2, owner: 'opponent' },
    offerBy: 'opponent',
  };
  const take: MatchAction = { type: 'take', side: 'player' };
  reply({ equity_dt: 1.2, equity_dp: 1.0, optimal_action: 'No Double' });
  const decision = await analyzeDecision(
    before,
    take,
    applyMatch(before, take),
  );
  expect(decision).toMatchObject({
    action: 'Take',
    alternative: 'Pass',
    position: { board: startingBoard(), cubeValue: 2 },
  });
  expect(decision?.equityLoss).toBeCloseTo(0.2);
  expect(JSON.parse(native.mock.calls[0][0])).toMatchObject({
    board: toSageBoard(startingBoard(), 'opponent'),
    away1: 3,
    away2: 4,
    cubeValue: 2,
    cubeOwner: 1,
  });
});

test('skips ineligible cube actions, engine failures and malformed scores', async () => {
  const before = preRoll('player');
  const crawford = { ...before, crawford: 'active' } as const;
  await expect(
    analyzeDecision(crawford, roll, applyMatch(crawford, roll)),
  ).resolves.toBeUndefined();
  await expect(
    analyzeDecision(
      preRoll('opponent'),
      roll,
      applyMatch(preRoll('opponent'), roll),
    ),
  ).resolves.toBeUndefined();
  expect(native).not.toHaveBeenCalled();

  native.mockRejectedValueOnce(new Error('native budget exceeded'));
  await expect(
    analyzeDecision(before, roll, applyMatch(before, roll)),
  ).resolves.toBeUndefined();
  reply({ equity_nd: 0.3, equity_dt: null, equity_dp: 1.0 });
  await expect(
    analyzeDecision(before, roll, applyMatch(before, roll)),
  ).resolves.toBeUndefined();
});

test('lets a caller retry transport errors without treating them as missing equity', async () => {
  const before = preRoll('player');
  const prepared = prepareDecision(before, roll, applyMatch(before, roll));
  if (!prepared) throw new Error('Expected a cube decision');

  native.mockRejectedValueOnce(new Error('engine temporarily unavailable'));
  await expect(
    analyzePreparedDecision(prepared, { retryEngineErrors: true }),
  ).rejects.toThrow('engine temporarily unavailable');

  reply({ equity_nd: 0.3, equity_dt: null, equity_dp: 1.0 });
  await expect(
    analyzePreparedDecision(prepared, { retryEngineErrors: true }),
  ).resolves.toBeUndefined();
});
