import { playStep, type Board, type Move } from '../../game/rules';

export type OpponentMotion = { moveMs: number; gapMs: number; leadMs?: number };

export const opponentMotion: OpponentMotion = {
  moveMs: 620,
  gapMs: 230,
  leadMs: 270,
};

export type MoveFrame = {
  index: number;
  board: Board;
  next: Board;
  step: Move;
};

export async function playOpponentMoves(
  start: Board,
  steps: readonly Move[],
  motion: OpponentMotion & {
    move(frame: MoveFrame, duration: number): Promise<boolean>;
    pause(duration: number): Promise<boolean>;
  },
): Promise<boolean> {
  if (
    steps.length > 0 &&
    motion.leadMs &&
    !(await motion.pause(motion.leadMs))
  ) {
    return false;
  }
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
