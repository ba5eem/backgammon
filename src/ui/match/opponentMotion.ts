import { playStep, type Board, type Move } from '../../game/rules';

export const opponentMotion = { moveMs: 360, gapMs: 140 };

export type MoveFrame = {
  index: number;
  board: Board;
  next: Board;
  step: Move;
};

export async function playOpponentMoves(
  start: Board,
  steps: readonly Move[],
  motion: {
    moveMs: number;
    gapMs: number;
    move(frame: MoveFrame, duration: number): Promise<boolean>;
    pause(duration: number): Promise<boolean>;
  },
): Promise<boolean> {
  let board = start;
  for (const [index, step] of steps.entries()) {
    const next = playStep(board, 'opponent', step);
    if (!(await motion.move({ index, board, next, step }, motion.moveMs)))
      return false;
    board = next;
    if (index < steps.length - 1 && !(await motion.pause(motion.gapMs)))
      return false;
  }
  return true;
}
