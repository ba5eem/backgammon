import { startingBoard, type Move } from '../src/game/rules';
import {
  opponentMotion,
  opponentPace,
  playOpponentMoves,
} from '../src/ui/match/opponentMotion';
import { boardMetrics } from '../src/ui/match/boardLayout';

test('centers the capture lane and uses more vertical space when the phone has room', () => {
  const compact = boardMetrics(340, 580);
  const tall = boardMetrics(360, 760);
  expect(tall.barLeft + tall.barWidth / 2).toBeCloseTo(180);
  expect(tall.height).toBeGreaterThan(400);
  expect(tall.height).toBeGreaterThan(compact.height);
  expect(tall.checker).toBeLessThan(tall.column);
});

test('awaits each checker and the pause before starting the next move', async () => {
  const board = startingBoard();
  const steps: Move[] = [
    { from: 1, to: 4, die: 3 },
    { from: 4, to: 5, die: 1 },
  ];
  const events: string[] = [];
  let finishFirst = () => {};
  const playback = playOpponentMoves(board, steps, {
    moveMs: 220,
    gapMs: 85,
    async move(frame, duration) {
      events.push(`move to ${frame.step.to} in ${duration}`);
      if (frame.index === 0)
        await new Promise<void>(resolve => {
          finishFirst = resolve;
        });
      if (frame.index === 1) expect(frame.board.points[3]).toBe(-1);
      return true;
    },
    async pause(duration) {
      events.push(`pause ${duration}`);
      return true;
    },
  });
  expect(events).toEqual(['move to 4 in 220']);
  finishFirst();
  expect(await playback).toBe(true);
  expect(events).toEqual(['move to 4 in 220', 'pause 85', 'move to 5 in 220']);
});

test('stops playback when a checker animation is interrupted', async () => {
  const steps: Move[] = [
    { from: 1, to: 4, die: 3 },
    { from: 4, to: 5, die: 1 },
  ];
  const move = jest.fn(async () => false);
  const pause = jest.fn(async () => true);
  expect(
    await playOpponentMoves(startingBoard(), steps, {
      moveMs: 1,
      gapMs: 1,
      move,
      pause,
    }),
  ).toBe(false);
  expect(move).toHaveBeenCalledTimes(1);
  expect(pause).not.toHaveBeenCalled();
});

test('fits the available slot height without forcing a taller board', () => {
  for (const [width, height] of [
    [330, 268],
    [369, 510],
    [540, 300],
    [760, 600],
  ]) {
    const board = boardMetrics(width, height);
    expect(board.width).toBeLessThanOrEqual(width);
    expect(board.height).toBeLessThanOrEqual(height);
    expect(board.checker * 5 + 28).toBeLessThanOrEqual(board.rowHeight + 1e-9);
    expect(board.barLeft + board.barWidth / 2).toBeCloseTo(board.width / 2);
  }
});

test('opponent skill and style shape tempo while faster and slower settings preserve it', () => {
  const board = startingBoard();
  const position = { board, turn: 1 };
  const careful = {
    id: 'careful',
    weights: [0, 1, 1, 0, 1] as const,
    strength: 1,
  };
  const impulsive = {
    id: 'impulsive',
    weights: [1, 0, 0, 1, 0] as const,
    strength: 0,
  };
  const natural = opponentPace(opponentMotion, position, careful);
  expect(natural.leadMs).toBeGreaterThan(
    opponentPace(opponentMotion, position, impulsive).leadMs!,
  );
  expect(opponentPace(opponentMotion, position, careful)).toEqual(natural);
  const faster = { moveMs: 510, gapMs: 200, leadMs: 580 };
  expect(opponentPace(faster, position, careful).leadMs).toBeLessThan(
    natural.leadMs!,
  );
  expect(opponentPace(faster, position, careful).leadMs).toBeGreaterThan(
    opponentPace(faster, position, impulsive).leadMs!,
  );
  const slower = { moveMs: 1000, gapMs: 350, leadMs: 900 };
  expect(opponentPace(slower, position, careful).moveMs).toBeGreaterThan(
    natural.moveMs,
  );
  expect(opponentPace({ moveMs: 0, gapMs: 0 }, position, careful)).toEqual({
    moveMs: 0,
    gapMs: 0,
  });
});

test('the same opponent plans longer in contact than in a clear race', () => {
  const profile = {
    id: 'study',
    weights: [0, 1, 1, 0, 1] as const,
    strength: 0.55,
  };
  const board = startingBoard();
  const race = { ...board, points: [15, ...Array(22).fill(0), -15] };
  expect(
    opponentPace(opponentMotion, { board, turn: 2 }, profile).leadMs,
  ).toBeGreaterThan(
    opponentPace(opponentMotion, { board: race, turn: 2 }, profile).leadMs!,
  );
});
