import { type Roll } from './dice';
import { applyMatch, createMatch, type MatchState } from './match';
import { type Board } from './rules';

export type Lesson =
  | {
      id: 'opening' | 'contact' | 'bar' | 'race' | 'bear-off' | 'custom';
      title: string;
      prompt: string;
      kind: 'checker';
      dice: Roll;
      board?: Board;
    }
  | { id: 'offer' | 'response'; title: string; prompt: string; kind: 'cube' };

export const trainingLessons: readonly Lesson[] = [
  {
    id: 'opening',
    title: 'Start with 3–1',
    prompt:
      'Move toward point 1. Tap one of your checkers, then a legal destination. Use both dice when you can and confirm your turn.',
    kind: 'checker',
    dice: [3, 1],
  },
  {
    id: 'contact',
    title: 'Hit or build?',
    prompt: 'With 4–2, compare hitting the exposed checker on point 4 with building a safer home board. Consider the reply your move allows.',
    kind: 'checker',
    dice: [4, 2],
    board: position([[24, 2], [13, 4], [8, 3], [6, 4], [5, 2], [12, -5], [17, -3], [19, -5], [1, -1], [4, -1]], { player: 0, opponent: 0 }),
  },
  {
    id: 'race',
    title: 'Keep the race efficient',
    prompt: 'The checkers have passed each other. Use 5–3 to move toward home and compare the distribution you leave for the next roll.',
    kind: 'checker',
    dice: [5, 3],
    board: position([[12, 2], [9, 3], [7, 3], [4, 3], [2, 2], [16, -4], [19, -4], [21, -3], [24, -2]], { player: 2, opponent: 2 }),
  },
  {
    id: 'bar',
    title: 'Reenter from the bar',
    prompt:
      'Captured checkers reenter before you move any others. Two opposing checkers block a point. See which entry the roll allows.',
    kind: 'checker',
    dice: [5, 1],
  },
  {
    id: 'bear-off',
    title: 'Bear off in a race',
    prompt:
      'With your remaining checkers in the home board, remove checkers with an exact roll. A higher die can bear off the farthest checker when there is no checker on a higher point.',
    kind: 'checker',
    dice: [5, 3],
  },
  {
    id: 'offer',
    title: 'Double or roll?',
    prompt:
      'The cube is centered. Choose whether to double before rolling. If the opponent takes, they own the cube and the game is worth twice the points.',
    kind: 'cube',
  },
  {
    id: 'response',
    title: 'Take or pass?',
    prompt:
      'Your opponent has doubled. A pass gives up the current cube value and ends the game. A take doubles the stakes and gives you control of the cube.',
    kind: 'cube',
  },
];

function position(
  stacks: readonly (readonly [point: number, checkers: number])[],
  off: Board['off'],
  bar: Board['bar'] = { player: 0, opponent: 0 },
): Board {
  const points = Array<number>(24).fill(0);
  for (const [point, checkers] of stacks) points[point - 1] = checkers;
  return { points, off, bar };
}

export function trainingPosition(lesson: Lesson): MatchState {
  const base = createMatch(`training-${lesson.id}`);
  if (lesson.kind === 'checker') {
    const board =
      lesson.board ??
      (lesson.id === 'bar'
        ? position(
            [
              [15, 14],
              [12, -13],
              [24, -2],
            ],
            { player: 0, opponent: 0 },
            { player: 1, opponent: 0 },
          )
        : lesson.id === 'bear-off'
        ? position(
            [
              [5, 1],
              [3, 2],
              [20, -2],
              [24, -3],
            ],
            { player: 12, opponent: 10 },
          )
        : base.game.board);
    return applyMatch(
      { ...base, game: { phase: 'roll', side: 'player', board, turn: 3 } },
      { type: 'game', action: { type: 'roll', dice: lesson.dice } },
    );
  }
  const response = lesson.id === 'response';
  const board = response
    ? position(
        [
          [1, 2],
          [3, 2],
          [6, 2],
          [20, -1],
          [23, -2],
        ],
        { player: 9, opponent: 12 },
      )
    : position(
        [
          [1, 1],
          [2, 2],
          [4, 2],
          [19, -2],
          [21, -5],
          [23, -4],
        ],
        { player: 10, opponent: 4 },
      );
  return {
    ...base,
    game: {
      phase: 'roll',
      side: response ? 'opponent' : 'player',
      board,
      turn: 15,
    },
    offerBy: response ? 'opponent' : null,
  };
}
