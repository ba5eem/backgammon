import {
  applyCareerResult,
  openSage,
  type CareerMode,
  type CareerOpponent,
  type MatchRecord,
} from '../career/progression';
import {
  prepareDecision,
  type PreparedDecision,
  type ReviewDecision,
} from '../career/decisionQuality';
import {
  advanceTournament,
  attachTournamentMatch,
  currentTournamentOpponent,
  isTournament,
  type Tournament,
} from '../career/tournaments';
import { getRosterOpponent } from '../opponents/roster';
import { matchWinner, type MatchState } from '../game/match';
import {
  createJournal,
  isOpeningTie,
  recordJournal,
  resignJournal,
  type MatchJournal,
} from '../game/matchJournal';
import {
  validBoard,
  validMatch,
  InvalidMatchSave,
  type ActiveMatchStorage,
  type MatchSaveContext,
  type MatchSnapshotBackend,
} from './activeMatch';
import { validJournals } from './journalValidation';

type Slot = { match: MatchState; opponent: CareerOpponent };
type ReviewJob = { matchId: string; decision: PreparedDecision };

export type CareerSnapshot = {
  version: 3;
  active: Record<CareerMode, Slot | null>;
  history: MatchRecord[];
  jobs: ReviewJob[];
  reviews: Record<string, ReviewDecision[]>;
  journals: Record<string, MatchJournal>;
  tournaments: Tournament[];
};

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validRecord(value: unknown): value is MatchRecord {
  return (
    object(value) &&
    typeof value.id === 'string' &&
    (value.mode === 'career' || value.mode === 'practice') &&
    typeof value.opponentId === 'string' &&
    typeof value.opponentName === 'string' &&
    Number.isInteger(value.opponentTier) &&
    (value.winner === 'player' || value.winner === 'opponent') &&
    typeof value.resigned === 'boolean' &&
    Number.isInteger(value.games) &&
    Number.isFinite(value.endedAt) &&
    (value.ratingAfter === undefined || Number.isFinite(value.ratingAfter)) &&
    object(value.score) &&
    Number.isInteger(value.score.player) &&
    Number.isInteger(value.score.opponent)
  );
}

function validDecision(value: unknown): boolean {
  return (
    object(value) &&
    typeof value.id === 'string' &&
    object(value.position) &&
    object(value.position.board) &&
    Array.isArray(value.position.board.points) &&
    value.position.board.points.length === 24 &&
    object(value.position.board.bar) &&
    object(value.position.board.off) &&
    (value.kind === 'checker' || value.kind === 'cube') &&
    typeof value.action === 'string' &&
    Number.isInteger(value.turn) &&
    Number.isInteger(value.gameNumber)
  );
}

function validTournaments(value: unknown): value is Tournament[] {
  return (
    Array.isArray(value) &&
    value.every(isTournament) &&
    new Set(value.map(tournament => tournament.id)).size === value.length
  );
}

function decode(
  payload: string | Record<string, unknown> | null,
  legacyTournaments: () => Tournament[],
): CareerSnapshot {
  const empty: CareerSnapshot = {
    version: 3,
    active: { career: null, practice: null },
    history: [],
    jobs: [],
    reviews: {},
    journals: {},
    tournaments: [],
  };
  if (payload === null) return { ...empty, tournaments: legacyTournaments() };

  try {
    const parsed = typeof payload === 'string' ? JSON.parse(payload) : payload;
    if (parsed?.version === 1 && validMatch(parsed.match)) {
      const winner = matchWinner(parsed.match);
      const knownOpponent = getRosterOpponent(parsed.match.profileId);
      const opponent = knownOpponent
        ? {
            id: knownOpponent.id,
            name: knownOpponent.name,
            tier: knownOpponent.tier,
            rating: knownOpponent.rating,
          }
        : openSage;
      if (winner) {
        empty.history = applyCareerResult(empty.history, {
          id: parsed.match.id,
          mode: 'practice',
          opponent,
          winner,
          score: parsed.match.score,
          games: parsed.match.gameNumber,
          endedAt: 0,
          resigned: false,
        });
      } else {
        empty.active.practice = { match: parsed.match, opponent };
        empty.journals[parsed.match.id] = createJournal(
          'practice',
          opponent,
          parsed.match,
          false,
        );
      }
      return { ...empty, tournaments: legacyTournaments() };
    }
    if (
      (parsed?.version === 2 || parsed?.version === 3) &&
      (parsed.tournaments === undefined ||
        validTournaments(parsed.tournaments)) &&
      parsed.active &&
      (['career', 'practice'] as const).every(mode => {
        const slot = parsed.active[mode];
        return (
          slot === null ||
          (slot?.opponent &&
            typeof slot.opponent.id === 'string' &&
            typeof slot.opponent.name === 'string' &&
            Number.isFinite(slot.opponent.rating) &&
            Number.isInteger(slot.opponent.tier) &&
            validMatch(slot.match))
        );
      }) &&
      Array.isArray(parsed.history) &&
      parsed.history.every(validRecord) &&
      Array.isArray(parsed.jobs) &&
      parsed.jobs.every(
        (job: unknown) =>
          object(job) &&
          typeof job.matchId === 'string' &&
          validDecision(job.decision) &&
          object(job.decision) &&
          object(job.decision.request),
      ) &&
      object(parsed.reviews) &&
      Object.values(parsed.reviews).every(
        items =>
          Array.isArray(items) &&
          items.every(
            item =>
              validDecision(item) &&
              object(item) &&
              Number.isFinite(item.equityLoss) &&
              typeof item.reference === 'string' &&
              typeof item.alternative === 'string',
          ),
      )
    ) {
      if (parsed.version === 3 && validJournals(parsed.journals)) {
        return {
          ...parsed,
          tournaments: parsed.tournaments ?? legacyTournaments(),
        } as CareerSnapshot;
      }
      if (parsed.version === 2) {
        const active = parsed.active as CareerSnapshot['active'];
        const journals = Object.fromEntries(
          (['career', 'practice'] as const).flatMap(mode => {
            const slot = active[mode];
            return slot
              ? [
                  [
                    slot.match.id,
                    createJournal(mode, slot.opponent, slot.match, false),
                  ],
                ]
              : [];
          }),
        );
        return {
          ...parsed,
          version: 3,
          journals,
          tournaments: legacyTournaments(),
        } as CareerSnapshot;
      }
    }
  } catch {
    // Leave the existing SQLite record available for recovery.
  }
  throw new InvalidMatchSave('The saved career data could not be read.');
}

const backupFormat = 'matchroom.local-career';
const backupVersion = 1;

export function readCareerBackup(payload: string): CareerSnapshot {
  try {
    if (!payload || payload.length > 32 * 1024 * 1024) throw new Error();
    const backup: unknown = JSON.parse(payload);
    if (
      !object(backup) ||
      backup.format !== backupFormat ||
      backup.version !== backupVersion ||
      !object(backup.snapshot) ||
      backup.snapshot.version !== 3 ||
      !validTournaments(backup.snapshot.tournaments)
    )
      throw new Error();
    const snapshot = decode(backup.snapshot, () => []);
    const decisions = [
      ...snapshot.jobs.map(job => job.decision),
      ...Object.values(snapshot.reviews).flat(),
    ];
    if (
      decisions.some(
        ({ position }) =>
          !validBoard(position.board) ||
          !Number.isFinite(position.cubeValue) ||
          (position.dice !== undefined &&
            (!Array.isArray(position.dice) ||
              position.dice.length !== 2 ||
              position.dice.some(
                die => !Number.isInteger(die) || die < 1 || die > 6,
              ))),
      )
    )
      throw new Error();
    const ids = [
      ...snapshot.history.map(record => record.id),
      ...Object.keys(snapshot.journals),
      ...Object.keys(snapshot.reviews),
      ...snapshot.jobs.map(job => job.matchId),
      ...Object.values(snapshot.active).flatMap(slot =>
        slot ? [slot.match.id] : [],
      ),
    ];
    if (ids.some(id => !id || Object.hasOwn(Object.prototype, id)))
      throw new Error();
    return snapshot;
  } catch {
    throw new InvalidMatchSave(
      'This file is not a supported Matchroom backup.',
    );
  }
}

function updateTournamentResults(
  tournaments: Tournament[],
  history: MatchRecord[],
) {
  if (!tournaments.length || !history.length) return tournaments;
  const pending = new Map(history.map(record => [record.id, record]));
  const updated = tournaments.map(tournament => {
    const result =
      tournament.currentMatchId && pending.get(tournament.currentMatchId);
    return result ? advanceTournament(tournament, result) : tournament;
  });
  return updated.some((tournament, index) => tournament !== tournaments[index])
    ? updated
    : tournaments;
}

export function createCareerStorage(
  backend: MatchSnapshotBackend,
  legacyTournaments: () => Tournament[] = () => [],
) {
  let snapshot: CareerSnapshot | undefined;
  let reading: Promise<CareerSnapshot> | undefined;
  let writes = Promise.resolve();
  const listeners = new Set<(state: CareerSnapshot) => void>();

  function read(): Promise<CareerSnapshot> {
    if (snapshot) return Promise.resolve(snapshot);
    if (!reading) {
      const pending = (async () => {
        const loaded = decode(await backend.read(), legacyTournaments);
        const tournaments = updateTournamentResults(
          loaded.tournaments,
          loaded.history,
        );
        snapshot =
          tournaments === loaded.tournaments
            ? loaded
            : { ...loaded, tournaments };
        return snapshot;
      })();
      reading = pending;
      const clearPending = () => {
        if (reading === pending) reading = undefined;
      };
      pending.then(clearPending, clearPending);
    }
    return reading;
  }

  function enqueue(operation: () => Promise<void>) {
    const saved = writes.then(operation);
    writes = saved.catch(() => {});
    return saved;
  }

  async function persist(next: CareerSnapshot) {
    await backend.write(JSON.stringify(next));
    snapshot = next;
    for (const listener of listeners) listener(next);
  }

  function update(transform: (current: CareerSnapshot) => CareerSnapshot) {
    return enqueue(async () => {
      const current = await read();
      const next = transform(current);
      if (next !== current) await persist(next);
    });
  }

  async function exportBackup() {
    return JSON.stringify({
      format: backupFormat,
      version: backupVersion,
      snapshot: await load(),
    });
  }

  async function restoreBackup(payload: string) {
    const incoming = readCareerBackup(payload);
    return enqueue(async () => {
      // A user-confirmed restore can replace even a damaged destination save.
      if (reading) await reading.catch(() => {});
      await persist({
        ...incoming,
        tournaments: updateTournamentResults(
          incoming.tournaments,
          incoming.history,
        ),
      });
    });
  }

  function updateTournaments(
    transform: (current: Tournament[]) => Tournament[],
  ) {
    return update(current => ({
      ...current,
      tournaments: transform(current.tournaments),
    }));
  }

  function start(
    mode: CareerMode,
    match: MatchState,
    opponent: CareerOpponent,
    tournamentId?: string,
  ) {
    return update(current => {
      if (mode === 'career' && match.manualDice) {
        throw new Error('Manual dice is only available in Practice.');
      }
      const previous = current.active[mode]?.match;
      if (previous && !matchWinner(previous))
        throw new Error('Resume or resign the active match first.');
      let tournaments = current.tournaments;
      if (tournamentId) {
        const bracket = tournaments.find(item => item.id === tournamentId);
        if (
          mode !== 'career' ||
          !bracket ||
          currentTournamentOpponent(bracket)?.id !== opponent.id ||
          (bracket.currentMatchId && bracket.currentMatchId !== match.id)
        )
          throw new Error('The tournament round changed.');
        tournaments = tournaments.map(item =>
          item === bracket ? attachTournamentMatch(item, match.id) : item,
        );
      }
      return {
        ...current,
        tournaments,
        active: { ...current.active, [mode]: { match, opponent } },
        journals: {
          ...current.journals,
          [match.id]: createJournal(
            mode,
            opponent,
            match,
            match.gameNumber === 1 &&
              match.game.phase === 'opening' &&
              !match.result,
          ),
        },
      };
    });
  }

  function save(
    mode: CareerMode,
    match: MatchState,
    time: number,
    context?: MatchSaveContext,
  ) {
    return update(current => {
      const slot = current.active[mode];
      if (
        !slot ||
        slot.match.id !== match.id ||
        (context && slot.match !== context.before)
      ) {
        throw new Error('The active match changed.');
      }
      if (matchWinner(slot.match)) return current;
      if (mode === 'career' && context?.rollSource === 'manual') {
        throw new Error('Manual dice is only available in Practice.');
      }
      if (mode === 'career' && context?.automation === 'assisted') {
        throw new Error('Strategic assistance is only available in Practice.');
      }
      const actions =
        context?.actions ?? (context?.action ? [context.action] : []);
      if (
        mode === 'career' &&
        actions.some(action => action.type === 'resign-game')
      ) {
        throw new Error('Rated Career uses match resignation.');
      }
      if (match === slot.match && !isOpeningTie(match, context?.action))
        return current;
      const journal =
        current.journals[match.id] ??
        createJournal(mode, slot.opponent, slot.match, false);
      const recorded = recordJournal(
        journal,
        slot.match,
        match,
        time,
        actions,
        context?.rollSource ?? 'rng',
        context?.automation,
        context?.foregroundMs,
      );
      const winner = matchWinner(match);
      const history = winner
        ? applyCareerResult(current.history, {
            id: match.id,
            mode,
            opponent: slot.opponent,
            winner,
            score: match.score,
            games: match.gameNumber,
            endedAt: time,
            resigned: match.result?.reason === 'resign',
          })
        : current.history;
      const decision =
        context?.before &&
        context.action &&
        prepareDecision(context.before, context.action, match);
      return {
        ...current,
        active: { ...current.active, [mode]: { ...slot, match } },
        journals: { ...current.journals, [match.id]: recorded },
        history,
        tournaments: winner
          ? updateTournamentResults(current.tournaments, history)
          : current.tournaments,
        jobs:
          decision && !current.jobs.some(job => job.decision.id === decision.id)
            ? [...current.jobs, { matchId: match.id, decision }]
            : current.jobs,
      };
    });
  }

  function resign(mode: CareerMode, id: string, time: number) {
    return update(current => {
      const slot = current.active[mode];
      if (!slot || slot.match.id !== id || matchWinner(slot.match))
        return current;
      const { match, opponent } = slot;
      const journal =
        current.journals[id] ?? createJournal(mode, opponent, match, false);
      const history = applyCareerResult(current.history, {
        id,
        mode,
        opponent,
        winner: 'opponent',
        score: match.score,
        games: match.gameNumber - Number(match.result === null),
        endedAt: time,
        resigned: true,
      });
      return {
        ...current,
        history,
        tournaments: updateTournamentResults(current.tournaments, history),
        active: { ...current.active, [mode]: null },
        journals: { ...current.journals, [id]: resignJournal(journal, time) },
      };
    });
  }

  async function load() {
    await writes;
    return read();
  }

  function completeReview(
    job: ReviewJob,
    decision: ReviewDecision | undefined,
  ) {
    return update(current => {
      if (!current.jobs.includes(job)) return current;
      const id = job.matchId;
      return {
        ...current,
        jobs: current.jobs.filter(item => item.decision.id !== job.decision.id),
        reviews: decision
          ? {
              ...current.reviews,
              [id]: [...(current.reviews[id] ?? []), decision],
            }
          : current.reviews,
      };
    });
  }

  function resetMode(mode: CareerMode) {
    return update(current => {
      const removed = new Set(
        current.history
          .filter(record => record.mode === mode)
          .map(record => record.id),
      );
      const activeId = current.active[mode]?.match.id;
      if (activeId) removed.add(activeId);
      for (const [id, journal] of Object.entries(current.journals)) {
        if (journal.mode === mode) removed.add(id);
      }
      if (
        removed.size === 0 &&
        (mode !== 'career' || current.tournaments.length === 0)
      )
        return current;
      return {
        ...current,
        active: { ...current.active, [mode]: null },
        history: current.history.filter(record => !removed.has(record.id)),
        tournaments: mode === 'career' ? [] : current.tournaments,
        jobs: current.jobs.filter(job => !removed.has(job.matchId)),
        reviews: Object.fromEntries(
          Object.entries(current.reviews).filter(([id]) => !removed.has(id)),
        ),
        journals: Object.fromEntries(
          Object.entries(current.journals).filter(([id]) => !removed.has(id)),
        ),
      };
    });
  }

  function discardPractice() {
    return update(current => {
      const match = current.active.practice?.match;
      if (!match || matchWinner(match)) return current;
      return {
        ...current,
        active: { ...current.active, practice: null },
        jobs: current.jobs.filter(job => job.matchId !== match.id),
        journals: Object.fromEntries(
          Object.entries(current.journals).filter(([id]) => id !== match.id),
        ),
      };
    });
  }

  function scope(mode: CareerMode): ActiveMatchStorage {
    return {
      async load() {
        return (await load()).active[mode]?.match ?? null;
      },
      save(match, context) {
        return save(mode, match, Date.now(), context);
      },
    };
  }

  return {
    load,
    exportBackup,
    restoreBackup,
    updateTournaments,
    start,
    save,
    resign,
    resetMode,
    discardPractice,
    scope,
    completeReview,
    subscribe(listener: (state: CareerSnapshot) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
