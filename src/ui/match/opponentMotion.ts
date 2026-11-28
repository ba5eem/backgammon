import { playStep, type Board, type Move } from '../../game/rules';
import { turnDraw } from '../../opponents/policy';
import { type RosterOpponent } from '../../opponents/roster';

export type OpponentMotion = {
  moveMs: number;
  gapMs: number;
  leadMs?: number;
  holdMs?: number;
};

export const opponentMotion: OpponentMotion = {
  moveMs: 750,
  gapMs: 270,
  leadMs: 720,
  holdMs: 420,
};

export function opponentPace(
  base: OpponentMotion,
  position: { board: Board; turn: number },
  profile: Pick<RosterOpponent, 'id' | 'strength' | 'weights'>,
): OpponentMotion {
  const [hit, cover, home, escape, anchor] = profile.weights;
  const style = Math.max(
    -0.28,
    Math.min(
      0.28,
      (cover + anchor * 0.7 + home * 0.4 - hit - escape * 0.55) * 0.18,
    ),
  );
  const cadence = (turnDraw(profile.id, 0, 0) - 0.5) * 0.3;
  const hesitation = (turnDraw(profile.id, 1, position.turn) - 0.5) * 0.16;
  const experience = profile.strength - 0.5;
  const { board } = position;
  let behindOpponent = false;
  const onBar = board.bar.player > 0 || board.bar.opponent > 0;
  const contact =
    onBar ||
    board.points.some(count => {
      if (count < 0) behindOpponent = true;
      return behindOpponent && count > 0;
    });
  const positionFactor = contact
    ? 0.1 + experience * 0.34 + (onBar ? 0.13 : 0)
    : -0.22 - experience * 0.15;
  const thought = Math.max(
    0.82,
    1 + style + cadence + hesitation + positionFactor,
  );
  const movement = 1 + style * 0.45 + cadence * 0.65 - experience * 0.1;
  return {
    ...base,
    moveMs: Math.round(base.moveMs * movement),
    gapMs: Math.round(base.gapMs * (1 + style * 0.65 + cadence)),
    ...(base.leadMs !== undefined && {
      leadMs: Math.round(base.leadMs * thought),
    }),
  };
}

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
  if (motion.leadMs && !(await motion.pause(motion.leadMs))) {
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
  return !steps.length || !motion.holdMs || motion.pause(motion.holdMs);
}
