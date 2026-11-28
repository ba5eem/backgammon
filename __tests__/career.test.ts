import {
  careerStats,
  applyCareerResult,
  type Completion,
} from '../src/career/progression';
import { applyMatch, createMatch, type MatchAction } from '../src/game/match';
import { createTournament } from '../src/career/tournaments';
import { createCareerStorage } from '../src/storage/careerStorage';

const opponent = { id: 'flint-v1', name: 'Flint', rating: 1200, tier: 0 };
const completion: Completion = {
  id: 'career-one',
  mode: 'career',
  opponent,
  winner: 'player',
  score: { player: 5, opponent: 2 },
  games: 4,
  endedAt: 1,
  resigned: false,
};

test('rates only career results and counts each match once', () => {
  let history = applyCareerResult([], completion);
  expect(careerStats(history)).toMatchObject({
    rating: 1212,
    peak: 1212,
    firstWins: ['flint-v1'],
    matches: 1,
    games: 4,
    wins: 1,
    losses: 0,
  });
  expect(applyCareerResult(history, completion)).toBe(history);
  history = applyCareerResult(history, {
    ...completion,
    id: 'practice',
    mode: 'practice',
    winner: 'opponent',
  });
  expect(careerStats(history)).toMatchObject({
    rating: 1212,
    matches: 2,
    games: 8,
    losses: 1,
  });
  history = applyCareerResult(history, {
    ...completion,
    id: 'loss',
    winner: 'opponent',
    resigned: true,
    games: 0,
  });
  expect(careerStats(history)).toMatchObject({
    rating: 1200,
    peak: 1212,
    firstWins: ['flint-v1'],
  });
});

test('migrates a legacy save, keeps mode saves separate and records a resignation once', async () => {
  let payload = JSON.stringify({
    version: 1,
    match: createMatch('legacy', 3, 'flint-v1'),
  });
  const backend = {
    read: async () => payload,
    write: async (value: string) => {
      payload = value;
    },
  };
  const storage = createCareerStorage(backend);
  expect((await storage.load()).active.practice?.match.id).toBe('legacy');
  await storage.start('career', createMatch('career'), opponent);
  await Promise.all([
    storage.resign('career', 'career', 50),
    storage.resign('career', 'career', 60),
  ]);
  const persisted = await createCareerStorage(backend).load();
  expect(persisted.active.practice?.match.id).toBe('legacy');
  expect(persisted.active.career).toBeNull();
  expect(persisted.history).toMatchObject([
    {
      mode: 'career',
      winner: 'opponent',
      games: 0,
      resigned: true,
      ratingAfter: 1188,
    },
  ]);
});

test('commits scores, match history and review input together and rejects stale writes', async () => {
  const start = createMatch('career');
  const before = {
    ...start,
    game: {
      phase: 'roll' as const,
      side: 'player' as const,
      board: start.game.board,
      turn: 2,
    },
    result: { winner: 'player' as const, points: 1, reason: 'drop' as const },
  };
  const end = { ...before, score: { player: 5, opponent: 2 }, gameNumber: 3 };
  let payload: string | null = null;
  let fail = false;
  const storage = createCareerStorage({
    read: async () => payload,
    async write(next) {
      if (fail) throw new Error('disk');
      payload = next;
    },
  });
  await storage.start('career', start, opponent);
  fail = true;
  await expect(storage.save('career', end, 80)).rejects.toThrow('disk');
  expect((await storage.load()).history).toHaveLength(0);
  fail = false;
  await storage.save('career', end, 80);
  await storage.save('career', end, 90);
  expect((await storage.load()).history).toMatchObject([
    { games: 3, ratingAfter: 1212, endedAt: 80 },
  ]);
  await expect(
    storage.save('career', createMatch('wrong'), 100),
  ).rejects.toThrow('changed');
});

test('restores queued decisions and writes a review exactly once after completion', async () => {
  let payload: string | null = null;
  const backend = {
    read: async () => payload,
    write: async (next: string) => {
      payload = next;
    },
  };
  const storage = createCareerStorage(backend);
  const initial = createMatch('review', 1);
  const rolled = applyMatch(initial, {
    type: 'game',
    action: { type: 'roll', dice: [3, 1] },
  });
  const one = applyMatch(rolled, {
    type: 'game',
    action: { type: 'move', from: 8, to: 5 },
  });
  const two = applyMatch(one, {
    type: 'game',
    action: { type: 'move', from: 6, to: 5 },
  });
  await storage.start('practice', two, opponent);
  const action: MatchAction = { type: 'game', action: { type: 'confirm' } };
  const committed = applyMatch(two, action);
  await storage.scope('practice').save(committed, { before: two, action });
  await storage.resign('practice', 'review', 100);
  const restored = createCareerStorage(backend);
  const [job] = (await restored.load()).jobs;
  expect(job.decision).toMatchObject({ kind: 'checker', action: '8/5 6/5' });
  const reference = {
    ...job.decision,
    alternative: '13/10 24/23',
    equityLoss: 0.12,
    reference: 'Open Sage · 1-ply',
  };
  await restored.completeReview(job, reference);
  await restored.completeReview(job, reference);
  const saved = await createCareerStorage(backend).load();
  expect(saved.jobs).toHaveLength(0);
  expect(saved.reviews.review).toHaveLength(1);
  expect(saved.history).toHaveLength(1);
});

test('backs up and atomically restores local progression, matches and tournaments', async () => {
  let sourceRow: string | null = null;
  const tournament = createTournament('club', 'old-phone-bracket', 1);
  const source = createCareerStorage(
    {
      read: async () => sourceRow,
      write: async row => {
        sourceRow = row;
      },
    },
    () => [tournament],
  );
  await source.start(
    'career',
    createMatch('source-career', 5, opponent.id),
    opponent,
  );
  await source.resign('career', 'source-career', 100);
  await source.start('practice', createMatch('source-practice'), opponent);
  const backup = await source.exportBackup();

  let destinationRow: string | null = null;
  let failWrite = false;
  const destinationBackend = {
    read: async () => destinationRow,
    write: async (row: string) => {
      if (failWrite) throw new Error('disk');
      destinationRow = row;
    },
  };
  const destination = createCareerStorage(destinationBackend);
  await destination.start(
    'practice',
    createMatch('destination-only'),
    opponent,
  );
  await expect(destination.restoreBackup('{ invalid')).rejects.toThrow();
  failWrite = true;
  await expect(destination.restoreBackup(backup)).rejects.toThrow('disk');
  expect((await destination.load()).active.practice?.match.id).toBe(
    'destination-only',
  );
  failWrite = false;
  await destination.restoreBackup(backup);
  expect(await createCareerStorage(destinationBackend).load()).toEqual(
    await source.load(),
  );

  await destination.resetMode('career');
  expect(await destination.load()).toMatchObject({
    active: { career: null, practice: { match: { id: 'source-practice' } } },
    history: [],
    tournaments: [],
  });
});

test('rejects malformed tournaments without replacing the local career', async () => {
  const write = jest.fn(async (_row: string) => {});
  const storage = createCareerStorage({ read: async () => null, write });
  const backup = JSON.parse(await storage.exportBackup());
  backup.snapshot.tournaments = [{ id: 'not-a-bracket' }];
  await expect(storage.restoreBackup(JSON.stringify(backup))).rejects.toThrow();
  expect(write).not.toHaveBeenCalled();
});
