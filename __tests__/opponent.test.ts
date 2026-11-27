import NativeEngine from '../specs/NativeBackgammonEngine';
import { createMatch, type MatchState } from '../src/game/match';
import { rollDice } from '../src/game/dice';
import { legalTurns, startingBoard, type Board } from '../src/game/rules';
import { applyAction, createGame, type MovingGame } from '../src/game/state';
import {
  chooseOpponentCube,
  chooseOpponentTurn,
  commitOpponentTurn,
  toSageBoard,
} from '../src/opponents/baseline';

jest.mock('../specs/NativeBackgammonEngine', () => ({
  __esModule: true,
  default: { analyze: jest.fn() },
}));

const nativeAnalyze = jest.mocked(NativeEngine!.analyze);
beforeEach(() => nativeAnalyze.mockReset());

function opponentOpening(): MovingGame {
  const opening = applyAction(createGame(), { type: 'roll', dice: [1, 3] });
  if (opening.phase !== 'move') throw new Error('Expected a moving game');
  return opening;
}

test('encodes point signs and bar counts from both engine perspectives', () => {
  const board: Board = {
    ...startingBoard(),
    points: [2, ...Array(22).fill(0), -3],
    bar: { player: 4, opponent: 5 },
  };
  expect(toSageBoard(board, 'player')).toEqual([
    5,
    2,
    ...Array(22).fill(0),
    -3,
    4,
  ]);
  expect(toSageBoard(board, 'opponent')).toEqual([
    4,
    3,
    ...Array(22).fill(0),
    -2,
    5,
  ]);
});

test('commits the highest-ranked board that matches a legal full turn', async () => {
  const state = opponentOpening();
  const target = [
    0, -2, 0, 0, 0, 2, 4, 0, 2, 0, 0, 0, -5, 5, 0, 0, 0, -3, 0, -5, 0, 0, 0, 0,
    2, 0,
  ];
  nativeAnalyze.mockImplementation(async input => {
    const request = JSON.parse(input);
    expect(request).toMatchObject({
      kind: 'checker',
      die1: 1,
      die2: 3,
      away1: 1,
      away2: 1,
      ply: 1,
    });
    return JSON.stringify({
      id: request.id,
      kind: 'checker',
      elapsedMs: 1,
      analysis: {
        moves: [
          { board: [], equity: 0.5 },
          { board: target, equity: 0.3 },
        ],
      },
    });
  });
  const decision = await chooseOpponentTurn(state);
  expect(decision).toMatchObject({ fallback: false });
  const committed = commitOpponentTurn(state, state, decision);
  expect(committed).toMatchObject({ phase: 'roll', side: 'player', turn: 1 });
  expect(toSageBoard(committed.board, 'opponent')).toEqual(target);
  expect(commitOpponentTurn(committed, state, decision)).toBe(committed);
});

test('uses a legal full turn on engine failure', async () => {
  nativeAnalyze.mockRejectedValueOnce(new Error('native budget exceeded'));
  const state = opponentOpening();
  const decision = await chooseOpponentTurn(state);
  expect(decision.fallback).toBe(true);
  expect(decision.steps).toHaveLength(2);
  const committed = commitOpponentTurn(state, state, decision);
  expect(committed).toMatchObject({ phase: 'roll', side: 'player', turn: 1 });
});

test('passes a blocked AI turn without querying the engine', async () => {
  const initial = opponentOpening();
  const board: Board = {
    points: [2, 0, 2, ...Array(21).fill(0)],
    bar: { player: 0, opponent: 1 },
    off: { player: 11, opponent: 14 },
  };
  const state = { ...initial, board, beforeTurn: board };
  const decision = await chooseOpponentTurn(state);
  expect(nativeAnalyze).not.toHaveBeenCalled();
  expect(decision).toEqual({ steps: [], fallback: false });
  expect(commitOpponentTurn(state, state, decision)).toMatchObject({
    board,
    side: 'player',
    phase: 'roll',
  });
});

test('plays a reproducible full game and finishes with fifteen checkers off', async () => {
  nativeAnalyze.mockRejectedValue(new Error('engine temporarily unavailable'));
  let seed = 14580;
  const random = () => {
    seed = (1664525 * seed + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  let state = createGame();
  for (
    let attempt = 0;
    attempt < 300 && state.phase !== 'finished';
    attempt += 1
  ) {
    if (state.phase !== 'move')
      state = applyAction(state, { type: 'roll', dice: rollDice(random) });
    if (state.phase !== 'move') continue;
    if (state.side === 'opponent') {
      state = commitOpponentTurn(state, state, await chooseOpponentTurn(state));
    } else {
      const steps = legalTurns(state.board, state.side, state.dice)[0].steps;
      for (const { from, to } of steps)
        state = applyAction(state, { type: 'move', from, to });
      state = applyAction(state, { type: 'confirm' });
    }
    const { points, bar, off } = state.board;
    expect(
      bar.player +
        off.player +
        points.reduce((sum, p) => sum + Math.max(p, 0), 0),
    ).toBe(15);
    expect(
      bar.opponent +
        off.opponent +
        points.reduce((sum, p) => sum - Math.min(p, 0), 0),
    ).toBe(15);
  }
  if (state.phase !== 'finished') throw new Error('Expected a completed game');
  expect(state.board.off[state.winner]).toBe(15);
});

test('uses the cube offerer’s perspective and reads the take decision even when Sage would not offer', async () => {
  const match: MatchState = {
    ...createMatch('match', 7),
    score: { player: 2, opponent: 4 },
    cube: { value: 2, owner: 'player' },
    offerBy: 'player',
    game: { phase: 'roll', turn: 3, board: startingBoard(), side: 'player' },
  };
  nativeAnalyze.mockImplementationOnce(async input => {
    const request = JSON.parse(input);
    expect(request).toMatchObject({
      kind: 'cube',
      away1: 5,
      away2: 3,
      cubeOwner: 1,
      cubeValue: 2,
    });
    return JSON.stringify({
      id: request.id,
      kind: 'cube',
      elapsedMs: 1,
      analysis: {
        optimal_action: 'No Double',
        should_double: false,
        should_take: false,
        optimal_equity: 0,
      },
    });
  });
  expect(await chooseOpponentCube(match, 'player')).toEqual({
    double: false,
    take: false,
  });
});
