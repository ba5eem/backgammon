import { type MatchJournal } from '../game/matchJournal';
import { validMatch } from './activeMatch';

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function int(value: unknown, min: number, max = Number.MAX_SAFE_INTEGER) {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= min &&
    value <= max
  );
}

function side(value: unknown) {
  return value === 'player' || value === 'opponent';
}

function dice(value: unknown) {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    value.every(die => int(die, 1, 6))
  );
}

function validAction(value: unknown) {
  if (!object(value)) return false;
  switch (value.type) {
    case 'offer':
    case 'take':
    case 'drop':
    case 'resign-game':
      return side(value.side);
    case 'next-game':
      return true;
    case 'game': {
      const action = value.action;
      if (!object(action)) return false;
      switch (action.type) {
        case 'roll':
          return dice(action.dice);
        case 'move':
          return (
            (action.from === 'bar' || int(action.from, 1, 24)) &&
            (action.to === 'off' || int(action.to, 1, 24)) &&
            (action.die === undefined || int(action.die, 1, 6))
          );
        case 'undo':
        case 'undo-all':
        case 'confirm':
          return true;
      }
    }
  }
  return false;
}

function validRoll(value: unknown) {
  return (
    object(value) &&
    Number.isFinite(value.at) &&
    int(value.gameNumber, 1) &&
    int(value.turn, 0) &&
    (value.side === 'opening' || side(value.side)) &&
    dice(value.dice) &&
    (value.source === 'manual' || value.source === 'rng') &&
    validAutomation(value.automation)
  );
}

function validAutomation(value: unknown) {
  return value === undefined || value === 'guaranteed' || value === 'assisted';
}

function validEntry(value: unknown, id: string) {
  if (!object(value) || !Number.isFinite(value.at)) return false;
  if (value.kind === 'resign') return true;
  if (value.kind === 'checkpoint')
    return validMatch(value.match) && value.match.id === id;
  const result = value.result;
  return (
    value.kind === 'actions' &&
    Array.isArray(value.actions) &&
    value.actions.length > 0 &&
    value.actions.every(validAction) &&
    (value.foregroundMs === undefined || int(value.foregroundMs, 0)) &&
    validAutomation(value.automation) &&
    (value.roll === undefined || validRoll(value.roll)) &&
    (result === undefined ||
      (object(result) &&
        side(result.winner) &&
        int(result.points, 1) &&
        ['single', 'gammon', 'backgammon', 'drop', 'resign'].some(
          reason => reason === result.reason,
        )))
  );
}

export function validJournals(
  value: unknown,
): value is Record<string, MatchJournal> {
  return (
    object(value) &&
    Object.entries(value).every(([id, journal]) => {
      if (!object(journal)) return false;
      const opponent = journal.opponent;
      return (
        (journal.mode === 'career' || journal.mode === 'practice') &&
        object(opponent) &&
        typeof opponent.id === 'string' &&
        typeof opponent.name === 'string' &&
        Number.isFinite(opponent.rating) &&
        int(opponent.tier, 0) &&
        validMatch(journal.initial) &&
        journal.initial.id === id &&
        typeof journal.complete === 'boolean' &&
        Array.isArray(journal.entries) &&
        journal.entries.every(entry => validEntry(entry, id))
      );
    })
  );
}
