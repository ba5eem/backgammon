import { type CareerMode, type CareerOpponent } from '../career/progression';
import { type Roll } from './dice';
import { applyMatch, type MatchAction, type MatchState } from './match';
import { type Side } from './rules';

export type DiceSource = 'rng' | 'manual';
export type MatchAutomation = 'guaranteed' | 'assisted';
export type RecordedRoll = {
  at: number;
  gameNumber: number;
  turn: number;
  side: Side | 'opening';
  dice: Roll;
  source: DiceSource;
  automation?: MatchAutomation;
};
type GameResult = NonNullable<MatchState['result']>;
type ActionEntry = {
  kind: 'actions';
  at: number;
  foregroundMs?: number;
  actions: readonly MatchAction[];
  roll?: RecordedRoll;
  result?: GameResult;
  automation?: MatchAutomation;
};
type JournalEntry =
  | ActionEntry
  | { kind: 'checkpoint'; at: number; match: MatchState }
  | { kind: 'resign'; at: number };

export type MatchJournal = {
  mode: CareerMode;
  opponent: CareerOpponent;
  initial: MatchState;
  complete: boolean;
  entries: readonly JournalEntry[];
};

export function createJournal(
  mode: CareerMode,
  opponent: CareerOpponent,
  initial: MatchState,
  complete: boolean,
): MatchJournal {
  return { mode, opponent, initial, complete, entries: [] };
}

export function isOpeningTie(match: MatchState, action?: MatchAction): boolean {
  return (
    !match.result &&
    !match.offerBy &&
    match.game.phase === 'opening' &&
    isRollAction(action) &&
    action.action.dice.length === 2 &&
    action.action.dice[0] === action.action.dice[1] &&
    Number.isInteger(action.action.dice[0]) &&
    action.action.dice[0] >= 1 &&
    action.action.dice[0] <= 6
  );
}

type RollAction = { type: 'game'; action: { type: 'roll'; dice: Roll } };
function isRollAction(action: MatchAction | undefined): action is RollAction {
  return action?.type === 'game' && action.action.type === 'roll';
}

export function recordJournal(
  journal: MatchJournal,
  before: MatchState,
  next: MatchState,
  at: number,
  actions: readonly MatchAction[],
  source: DiceSource,
  automation?: MatchAutomation,
  foregroundMs?: number,
): MatchJournal {
  if (actions.length === 0) {
    if (next === before) return journal;
    return {
      ...journal,
      complete: false,
      entries: [...journal.entries, { kind: 'checkpoint', at, match: next }],
    };
  }
  const action = actions.length === 1 ? actions[0] : undefined;
  const played =
    action?.type === 'game' &&
    action.action.type === 'move' &&
    next.game.phase === 'move'
      ? next.game.steps.at(-1)
      : undefined;
  const recorded = played
    ? [{ type: 'game' as const, action: { type: 'move' as const, ...played } }]
    : actions;
  const rollAction = recorded.find(isRollAction);
  const game = before.game;
  const roll =
    rollAction && (game.phase === 'opening' || game.phase === 'roll')
      ? {
          at,
          gameNumber: before.gameNumber,
          turn: game.turn,
          side: game.phase === 'opening' ? ('opening' as const) : game.side,
          dice: rollAction.action.dice,
          source,
          ...(automation && { automation }),
        }
      : undefined;
  const result = !before.result && next.result ? next.result : undefined;
  const entry: ActionEntry = {
    kind: 'actions',
    at,
    actions: recorded,
    ...(foregroundMs && { foregroundMs }),
    ...(roll && { roll }),
    ...(result && { result }),
    ...(automation && { automation }),
  };
  return { ...journal, entries: [...journal.entries, entry] };
}

export function resignJournal(journal: MatchJournal, at: number): MatchJournal {
  return { ...journal, entries: [...journal.entries, { kind: 'resign', at }] };
}

export type ReplayFrame = {
  match: MatchState;
  label: string;
  action?: MatchAction;
  at?: number;
  automation?: MatchAutomation;
};

function actionLabel(action: MatchAction, match: MatchState): string {
  switch (action.type) {
    case 'offer':
      return 'Double offered';
    case 'take':
      return 'Cube taken';
    case 'drop':
      return 'Cube passed';
    case 'next-game':
      return 'Next game';
    case 'resign-game':
      return 'Game resigned';
    case 'game': {
      const play = action.action;
      switch (play.type) {
        case 'roll': {
          const dice = play.dice.join('–');
          return isOpeningTie(match, action)
            ? `Opening tie ${dice}`
            : `Rolled ${dice}`;
        }
        case 'move':
          if (match.game.phase === 'move' && match.game.side === 'opponent') {
            const from =
              typeof play.from === 'number' ? 25 - play.from : play.from;
            const to = typeof play.to === 'number' ? 25 - play.to : play.to;
            return `${from}/${to}`;
          }
          return `${play.from}/${play.to}`;
        case 'undo':
          return 'Move undone';
        case 'undo-all':
          return 'Turn moves undone';
        case 'confirm':
          return 'Turn confirmed';
      }
    }
  }
}

export function replayMatch(journal: MatchJournal): ReplayFrame[] {
  let match = journal.initial;
  const frames: ReplayFrame[] = [
    {
      match,
      label: journal.complete ? 'Match started' : 'First saved position',
    },
  ];
  for (const entry of journal.entries) {
    if (entry.kind === 'actions') {
      for (const action of entry.actions) {
        const label = actionLabel(action, match);
        match = applyMatch(match, action);
        frames.push({
          match,
          action,
          label,
          at: entry.at,
          automation: entry.automation,
        });
      }
    } else if (entry.kind === 'checkpoint') {
      match = entry.match;
      frames.push({ match, label: 'Saved position', at: entry.at });
    } else {
      frames.push({ match, label: 'Match resigned', at: entry.at });
    }
  }
  return frames;
}

export function matchRolls(journal: MatchJournal): RecordedRoll[] {
  return journal.entries.flatMap(entry =>
    entry.kind === 'actions' && entry.roll ? [entry.roll] : [],
  );
}

type DiceCounts = {
  rolls: number;
  dice: number;
  distribution: number[];
  regularRolls: number;
  doubles: number;
};

function emptyDiceCounts(): DiceCounts {
  return {
    rolls: 0,
    dice: 0,
    distribution: [0, 0, 0, 0, 0, 0],
    regularRolls: 0,
    doubles: 0,
  };
}

function countRoll(
  counts: DiceCounts,
  dice: readonly number[],
  regular: boolean,
) {
  counts.rolls += 1;
  counts.dice += dice.length;
  for (const die of dice) counts.distribution[die - 1] += 1;
  if (regular) {
    counts.regularRolls += 1;
    if (dice[0] === dice[1]) counts.doubles += 1;
  }
}

function diceSummary(counts: DiceCounts) {
  return {
    ...counts,
    average: counts.dice
      ? counts.distribution.reduce(
          (sum, count, index) => sum + count * (index + 1),
          0,
        ) / counts.dice
      : null,
    doublesFrequency: counts.regularRolls
      ? counts.doubles / counts.regularRolls
      : null,
  };
}

export const fairDieFrequency = 1 / 6;
export const fairDoublesFrequency = 1 / 6;

export function diceStatistics(journals: Iterable<MatchJournal>) {
  const all = emptyDiceCounts();
  const player = emptyDiceCounts();
  const opponent = emptyDiceCounts();
  for (const journal of journals) {
    if (journal.initial.manualDice) continue;
    const rolls = matchRolls(journal);
    const manualGames = new Set(
      rolls
        .filter(roll => roll.source === 'manual')
        .map(roll => roll.gameNumber),
    );
    for (const { gameNumber, side, dice } of rolls) {
      if (manualGames.has(gameNumber)) continue;
      countRoll(all, dice, side !== 'opening');
      if (side === 'opening') {
        countRoll(player, [dice[0]], false);
        countRoll(opponent, [dice[1]], false);
      } else {
        countRoll(side === 'player' ? player : opponent, dice, true);
      }
    }
  }
  return {
    all: diceSummary(all),
    player: diceSummary(player),
    opponent: diceSummary(opponent),
  };
}

export function observedGameResults(journals: Iterable<MatchJournal>) {
  const results: (GameResult & { automation?: MatchAutomation })[] = [];
  for (const journal of journals) {
    for (const entry of journal.entries) {
      if (entry.kind === 'actions' && entry.result) {
        results.push({ ...entry.result, automation: entry.automation });
      }
    }
  }
  return results;
}

export function recordedForeground(journals: Iterable<MatchJournal>) {
  let milliseconds = 0;
  for (const journal of journals) {
    for (const entry of journal.entries) {
      if (entry.kind === 'actions') milliseconds += entry.foregroundMs ?? 0;
    }
  }
  return milliseconds;
}
