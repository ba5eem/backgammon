import {
  canOfferDouble,
  matchLengths,
  type MatchAction,
  type MatchState,
} from '../game/match';
import { applyAction, type GameState } from '../game/state';
import { type Die } from '../game/dice';
import { type DiceSource, type MatchAutomation } from '../game/matchJournal';
import { type Board, type Move, type Side } from '../game/rules';

export type MatchSnapshotBackend = {
  read(): Promise<string | null>;
  write(payload: string): Promise<void>;
};

type Fields = Record<string, unknown>;
const fields = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' &&
  Number.isSafeInteger(value) &&
  value >= min &&
  value <= max;
const isSide = (value: unknown): value is Side =>
  value === 'player' || value === 'opponent';

function counts(value: unknown, max: number): value is Record<Side, number> {
  return (
    fields(value) &&
    integer(value.player, 0, max) &&
    integer(value.opponent, 0, max)
  );
}

export function validBoard(value: unknown): value is Board {
  if (
    !fields(value) ||
    !Array.isArray(value.points) ||
    value.points.length !== 24 ||
    !value.points.every(point => integer(point, -15, 15)) ||
    !counts(value.bar, 15) ||
    !counts(value.off, 15)
  )
    return false;
  const { points, bar, off } = value;
  return (
    points.reduce(
      (sum, point) => sum + Math.max(point, 0),
      bar.player + off.player,
    ) === 15 &&
    points.reduce(
      (sum, point) => sum - Math.min(point, 0),
      bar.opponent + off.opponent,
    ) === 15
  );
}

function validMove(value: unknown): value is Move {
  return (
    fields(value) &&
    integer(value.die, 1, 6) &&
    (value.from === 'bar' || integer(value.from, 1, 24)) &&
    (value.to === 'off' || integer(value.to, 1, 24))
  );
}

function validGame(value: unknown): value is GameState {
  if (
    !fields(value) ||
    !validBoard(value.board) ||
    !integer(value.turn, 0, Number.MAX_SAFE_INTEGER)
  )
    return false;
  if (value.phase === 'opening') return value.turn === 0;
  if (value.phase === 'finished')
    return isSide(value.winner) && value.board.off[value.winner] === 15;
  if (!isSide(value.side)) return false;
  if (value.phase === 'roll') return true;
  if (
    value.phase !== 'move' ||
    !validBoard(value.beforeTurn) ||
    !Array.isArray(value.dice) ||
    value.dice.length !== 2 ||
    !value.dice.every(die => integer(die, 1, 6)) ||
    !Array.isArray(value.steps) ||
    value.steps.length > 4 ||
    !value.steps.every(validMove) ||
    (value.side === 'opponent' && value.steps.length !== 0)
  )
    return false;
  let restored: GameState = {
    phase: 'move',
    board: value.beforeTurn,
    beforeTurn: value.beforeTurn,
    turn: value.turn,
    side: value.side,
    dice: [value.dice[0] as Die, value.dice[1] as Die],
    steps: [],
  };
  for (const { from, to, die } of value.steps) {
    const next = applyAction(restored, { type: 'move', from, to, die });
    if (next === restored) return false;
    restored = next;
  }
  const { bar, off, points } = restored.board;
  return (
    bar.player === value.board.bar.player &&
    bar.opponent === value.board.bar.opponent &&
    off.player === value.board.off.player &&
    off.opponent === value.board.off.opponent &&
    points.every(
      (point, index) => point === (value.board as Board).points[index],
    )
  );
}

export function validMatch(value: unknown): value is MatchState {
  if (
    !fields(value) ||
    typeof value.id !== 'string' ||
    !value.id ||
    (value.manualDice !== undefined && value.manualDice !== true) ||
    (value.profileId !== undefined &&
      (typeof value.profileId !== 'string' || !value.profileId)) ||
    (value.strength !== undefined &&
      (typeof value.strength !== 'number' ||
        !Number.isFinite(value.strength) ||
        value.strength < 0 ||
        value.strength > 1)) ||
    !matchLengths.some(length => length === value.target) ||
    !counts(value.score, 100000) ||
    !integer(value.gameNumber, 1, 100000) ||
    !validGame(value.game) ||
    !['available', 'active', 'used'].some(
      status => status === value.crawford,
    ) ||
    !fields(value.cube) ||
    !integer(value.cube.value, 1, 32768) ||
    !Number.isInteger(Math.log2(value.cube.value)) ||
    (value.cube.owner !== null && !isSide(value.cube.owner))
  )
    return false;
  if (value.result !== null) {
    const { result } = value;
    if (
      value.offerBy !== null ||
      !fields(result) ||
      !isSide(result.winner) ||
      !integer(result.points, 1, value.score[result.winner]) ||
      !['single', 'gammon', 'backgammon', 'drop', 'resign'].some(
        reason => reason === result.reason,
      )
    )
      return false;
    if (result.reason === 'resign') return value.game.phase !== 'finished';
    return result.reason === 'drop'
      ? value.game.phase === 'roll'
      : value.game.phase === 'finished' && value.game.winner === result.winner;
  }
  if (
    value.game.phase === 'finished' ||
    value.score.player >= (value.target as number) ||
    value.score.opponent >= (value.target as number)
  )
    return false;
  return (
    value.offerBy === null ||
    (isSide(value.offerBy) &&
      canOfferDouble(
        { ...(value as MatchState), offerBy: null },
        value.offerBy,
      ))
  );
}

export class InvalidMatchSave extends Error {}

export function createActiveMatchStorage(backend: MatchSnapshotBackend) {
  let writes = Promise.resolve();
  return {
    async load(): Promise<MatchState | null> {
      await writes;
      const payload = await backend.read();
      if (payload === null) return null;
      let snapshot: unknown;
      try {
        snapshot = JSON.parse(payload);
      } catch {
        throw new InvalidMatchSave('The saved match is invalid.');
      }
      if (!fields(snapshot) || snapshot.version !== 1) {
        throw new InvalidMatchSave(
          'This saved match uses an unsupported version.',
        );
      }
      if (!validMatch(snapshot.match))
        throw new InvalidMatchSave('The saved match is invalid.');
      return snapshot.match;
    },
    save(match: MatchState): Promise<void> {
      const payload = JSON.stringify({ version: 1, match });
      const saved = writes.then(() => backend.write(payload));
      writes = saved.catch(() => {});
      return saved;
    },
  };
}

export type MatchSaveContext = {
  before: MatchState | null;
  action?: MatchAction;
  actions?: readonly MatchAction[];
  rollSource?: DiceSource;
  automation?: MatchAutomation;
  foregroundMs?: number;
};

export type ActiveMatchStorage = {
  load(): Promise<MatchState | null>;
  save(match: MatchState, context?: MatchSaveContext): Promise<void>;
};
