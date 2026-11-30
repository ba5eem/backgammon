import { type Die, type Roll } from './dice';
import {
  legalTurns,
  otherSide,
  playStep,
  startingBoard,
  type Board,
  type LegalTurn,
  type Move,
  type MoveDestination,
  type MoveSource,
  type Side,
} from './rules';

type TurnPosition = { board: Board; turn: number };
export type MovingGame = TurnPosition & {
  phase: 'move';
  side: Side;
  dice: Roll;
  beforeTurn: Board;
  steps: readonly Move[];
};
export type GameState =
  | (TurnPosition & { phase: 'opening' })
  | (TurnPosition & { phase: 'roll'; side: Side })
  | MovingGame
  | (TurnPosition & { phase: 'finished'; winner: Side });

export type GameAction =
  | { type: 'roll'; dice: Roll }
  | { type: 'move'; from: MoveSource; to: MoveDestination; die?: Die }
  | { type: 'undo' }
  | { type: 'undo-all' }
  | { type: 'confirm' };

export function createGame(board = startingBoard()): GameState {
  return { phase: 'opening', board, turn: 0 };
}

function sameStep(left: Move, right: Move): boolean {
  return (
    left.from === right.from && left.to === right.to && left.die === right.die
  );
}

function matchingTurns(state: MovingGame): LegalTurn[] {
  return legalTurns(state.beforeTurn, state.side, state.dice).filter(turn =>
    state.steps.every(
      (step, index) => turn.steps[index] && sameStep(step, turn.steps[index]),
    ),
  );
}

export function legalContinuations(state: GameState): Move[] {
  if (state.phase !== 'move') return [];
  const moves: Move[] = [];
  for (const turn of matchingTurns(state)) {
    const next = turn.steps[state.steps.length];
    if (next && !moves.some(move => sameStep(move, next))) moves.push(next);
  }
  return moves;
}

export function checkerChoices(state: MovingGame) {
  const moves: Move[] = [];
  const paths = new Map<MoveSource, Map<MoveDestination, Move[]>>();
  const turns = matchingTurns(state);
  for (const turn of turns) {
    const [first, ...remaining] = turn.steps.slice(state.steps.length);
    if (!first) continue;
    if (!moves.some(move => sameStep(move, first))) moves.push(first);
    const destinations =
      paths.get(first.from) ?? new Map<MoveDestination, Move[]>();
    paths.set(first.from, destinations);
    const path: Move[] = [];
    for (const step of [first, ...remaining]) {
      if (path.length && path.at(-1)?.to !== step.from) break;
      path.push(step);
      const prior = destinations.get(step.to);
      if (!prior || path.length < prior.length)
        destinations.set(step.to, [...path]);
    }
  }
  // Maximum-move and higher-die rules give all legal turns the same set of dice.
  const usableDice =
    turns[0]?.steps.slice(state.steps.length).map(step => step.die) ?? [];
  return { moves, paths, usableDice };
}

export function applyAction(state: GameState, action: GameAction): GameState {
  if (action.type === 'roll') {
    if (state.phase !== 'opening' && state.phase !== 'roll') return state;
    const [first, second] = action.dice;
    if (
      !action.dice.every(die => Number.isInteger(die) && die >= 1 && die <= 6)
    ) {
      return state;
    }
    if (state.phase === 'opening' && first === second) return state;
    return {
      ...state,
      phase: 'move',
      side:
        state.phase === 'roll'
          ? state.side
          : first > second
          ? 'player'
          : 'opponent',
      dice: action.dice,
      beforeTurn: state.board,
      steps: [],
    };
  }
  if (state.phase !== 'move') return state;

  switch (action.type) {
    case 'move': {
      const step = legalContinuations(state).find(
        move =>
          move.from === action.from &&
          move.to === action.to &&
          (action.die === undefined || move.die === action.die),
      );
      if (!step) return state;
      return {
        ...state,
        board: playStep(state.board, state.side, step),
        steps: [...state.steps, step],
      };
    }
    case 'undo-all':
      return state.steps.length === 0
        ? state
        : { ...state, steps: [], board: state.beforeTurn };
    case 'undo': {
      if (state.steps.length === 0) return state;
      const steps = state.steps.slice(0, -1);
      const board = steps.reduce(
        (position, step) => playStep(position, state.side, step),
        state.beforeTurn,
      );
      return { ...state, steps, board };
    }
    case 'confirm':
      if (legalContinuations(state).length > 0) return state;
      if (state.board.off[state.side] === 15) {
        return {
          phase: 'finished',
          board: state.board,
          turn: state.turn,
          winner: state.side,
        };
      }
      return {
        phase: 'roll',
        board: state.board,
        turn: state.turn + 1,
        side: otherSide(state.side),
      };
  }
}
