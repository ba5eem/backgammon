import { startingBoard, type Move } from '../src/game/rules';
import { playOpponentMoves } from '../src/ui/match/opponentMotion';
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
