import { rollDice } from '../src/game/dice';
import {
  applyMatch,
  createMatch,
  type MatchAction,
  type MatchState,
} from '../src/game/match';
import { legalTurns } from '../src/game/rules';
import {
  diceStatistics,
  matchRolls,
  observedGameResults,
  replayMatch,
} from '../src/game/matchJournal';
import { createCareerStorage } from '../src/storage/careerStorage';

const opponent = { id: 'flint-v1', name: 'Flint', rating: 1200, tier: 0 };
const roll = (
  dice: readonly [1 | 2 | 3 | 4 | 5 | 6, 1 | 2 | 3 | 4 | 5 | 6],
): MatchAction => ({ type: 'game', action: { type: 'roll', dice } });

function memoryBackend(initial: string | null = null) {
  let payload = initial;
  let failure = false;
  return {
    read: async () => payload,
    write: async (value: string) => {
      if (failure) throw new Error('disk');
      payload = value;
    },
    fail: (value: boolean) => {
      failure = value;
    },
  };
}

test('journals opening ties and a complete AI turn atomically, with exact dice after restore', async () => {
  const backend = memoryBackend();
  const storage = createCareerStorage(backend);
  const opening = createMatch('journal', 5);
  await storage.start('career', opening, opponent);
  await storage.save('career', opening, 10, {
    before: opening,
    action: roll([2, 2]),
  });

  const openingRoll = roll([1, 5]);
  const rolled = applyMatch(opening, openingRoll);
  await storage.save('career', rolled, 20, {
    before: opening,
    action: openingRoll,
  });
  if (rolled.game.phase !== 'move') throw new Error('Expected rolled turn');
  const chosen = legalTurns(rolled.game.board, 'opponent', rolled.game.dice)[0];
  const actions: MatchAction[] = chosen.steps.map(step => ({
    type: 'game',
    action: { type: 'move', ...step },
  }));
  actions.push({ type: 'game', action: { type: 'confirm' } });
  const after = actions.reduce(applyMatch, rolled);

  backend.fail(true);
  await expect(
    storage.save('career', after, 30, { before: rolled, actions }),
  ).rejects.toThrow('disk');
  expect((await storage.load()).journals.journal.entries).toHaveLength(2);
  backend.fail(false);
  await storage.save('career', after, 30, { before: rolled, actions });
  await expect(
    storage.save('career', after, 30, { before: rolled, actions }),
  ).rejects.toThrow('changed');
  await storage.resign('career', 'journal', 40);

  const restored = await createCareerStorage(backend).load();
  const journal = restored.journals.journal;
  expect(journal.complete).toBe(true);
  const frames = replayMatch(journal);
  expect(frames.at(-1)).toMatchObject({
    match: after,
    label: 'Match resigned',
  });
  expect(
    frames.filter(
      frame =>
        frame.action?.type === 'game' && frame.action.action.type === 'move',
    ),
  ).toHaveLength(chosen.steps.length);
  expect(matchRolls(journal)).toMatchObject([
    { side: 'opening', dice: [2, 2] },
    { side: 'opening', dice: [1, 5] },
  ]);
  expect(diceStatistics([journal])).toMatchObject({
    all: { rolls: 2, dice: 4, regularRolls: 0, doubles: 0 },
    player: { dice: 2, average: 1.5 },
    opponent: { dice: 2, average: 3.5 },
  });
  expect(restored.history[0]).toMatchObject({
    resigned: true,
    ratingAfter: 1188,
  });
});

test('marks migrated games as partial and does not add a manual-dice game to RNG statistics', async () => {
  const original = createMatch('legacy', 3);
  const backend = memoryBackend(
    JSON.stringify({ version: 1, match: original }),
  );
  const storage = createCareerStorage(backend);
  const base = (await storage.load()).active.practice!.match;
  expect((await storage.load()).journals.legacy.complete).toBe(false);
  const manual = roll([2, 3]);
  await storage.save('practice', applyMatch(base, manual), 10, {
    before: base,
    action: manual,
    rollSource: 'manual',
  });
  await storage.start('career', createMatch('rated'), opponent);
  const rated = (await storage.load()).active.career!.match;
  await expect(
    storage.save('career', applyMatch(rated, manual), 20, {
      before: rated,
      action: manual,
      rollSource: 'manual',
    }),
  ).rejects.toThrow('Manual dice');

  const restored = await createCareerStorage(backend).load();
  expect(restored.journals.legacy.complete).toBe(false);
  expect(matchRolls(restored.journals.legacy)).toMatchObject([
    { source: 'manual' },
  ]);
  expect(diceStatistics(Object.values(restored.journals)).all).toMatchObject({
    rolls: 0,
    dice: 0,
    average: null,
  });
});

test('all 36 pairs arise exactly once from equal-width RNG buckets', () => {
  const pairs = new Set<string>();
  for (let first = 0; first < 6; first += 1) {
    for (let second = 0; second < 6; second += 1) {
      const samples = [(first + 0.5) / 6, (second + 0.5) / 6];
      expect(rollDice(() => samples.shift()!)).toEqual([first + 1, second + 1]);
      pairs.add(`${first + 1}-${second + 1}`);
    }
  }
  expect(pairs.size).toBe(36);
});

test('migrates the rolled state from a version two save without inventing past rolls', async () => {
  const opening = createMatch('saved-v2', 5);
  const oldMatch = applyMatch(opening, roll([1, 4]));
  const backend = memoryBackend(
    JSON.stringify({
      version: 2,
      active: { career: { match: oldMatch, opponent }, practice: null },
      history: [],
      jobs: [],
      reviews: {},
    }),
  );
  const storage = createCareerStorage(backend);
  const restored = await storage.load();
  expect(restored.version).toBe(3);
  expect(restored.active.career?.match).toEqual(oldMatch);
  expect(restored.journals['saved-v2']).toMatchObject({
    complete: false,
    initial: oldMatch,
    entries: [],
  });
  expect(matchRolls(restored.journals['saved-v2'])).toHaveLength(0);
  expect(JSON.parse((await backend.read())!).version).toBe(2);
});

test('excludes even RNG rolls from a match configured for physical dice', async () => {
  const backend = memoryBackend();
  const storage = createCareerStorage(backend);
  const standard = createMatch('physical', 5);
  const manual = {
    ...standard,
    manualDice: true as const,
    game: {
      phase: 'roll' as const,
      side: 'opponent' as const,
      board: standard.game.board,
      turn: 1,
    },
  };
  await expect(storage.start('career', manual, opponent)).rejects.toThrow(
    'Manual dice',
  );
  await storage.start('practice', manual, opponent);
  const action = roll([6, 6]);
  await storage.save('practice', applyMatch(manual, action), 1, {
    before: manual,
    action,
  });
  const saved = await createCareerStorage(backend).load();
  expect(matchRolls(saved.journals.physical)).toMatchObject([
    { side: 'opponent', source: 'rng' },
  ]);
  expect(diceStatistics([saved.journals.physical]).all.dice).toBe(0);
});

test('records assisted outcomes and actual dice used without allowing Career assistance', async () => {
  const backend = memoryBackend();
  const storage = createCareerStorage(backend);
  const match = createMatch('assisted', 1);
  const points = Array(24).fill(0);
  points[0] = 1;
  points[23] = -1;
  const start = {
    ...match,
    game: {
      ...match.game,
      board: {
        points,
        bar: { player: 0, opponent: 0 },
        off: { player: 14, opponent: 14 },
      },
    },
  };
  await storage.start('practice', start, opponent);
  const draft: MatchAction = {
    type: 'game',
    action: { type: 'move', from: 1, to: 'off' },
  };
  const actions = [
    roll([6, 5]),
    draft,
    { type: 'game', action: { type: 'confirm' } } as const,
  ];
  let matchState: MatchState = start;
  for (const action of actions) {
    const next = applyMatch(matchState, action);
    await storage.save('practice', next, 1, {
      before: matchState,
      action,
      automation: 'assisted',
    });
    matchState = next;
  }
  const journal = (await createCareerStorage(backend).load()).journals.assisted;
  expect(replayMatch(journal)).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        action: {
          type: 'game',
          action: { type: 'move', from: 1, to: 'off', die: 6 },
        },
      }),
    ]),
  );
  expect(observedGameResults([journal])).toMatchObject([
    { winner: 'player', reason: 'single', automation: 'assisted' },
  ]);
  expect(matchRolls(journal)).toMatchObject([
    { automation: 'assisted', source: 'rng' },
  ]);
  const career = createMatch('unassisted', 5);
  await storage.start('career', career, opponent);
  const random = roll([1, 5]);
  await expect(
    storage.save('career', applyMatch(career, random), 2, {
      before: career,
      action: random,
      automation: 'assisted',
    }),
  ).rejects.toThrow('Strategic assistance');
});

test('data management removes only the explicitly selected mode or unfinished Practice slot', async () => {
  const backend = memoryBackend();
  const storage = createCareerStorage(backend);
  await storage.start('career', createMatch('rated-result'), opponent);
  await storage.resign('career', 'rated-result', 1);
  await storage.start('practice', createMatch('practice-result'), opponent);
  await storage.resign('practice', 'practice-result', 2);
  await storage.start('practice', createMatch('practice-draft'), opponent);
  await storage.start('career', createMatch('rated-draft'), opponent);

  await storage.discardPractice();
  const first = await storage.load();
  expect(first.active.practice).toBeNull();
  expect(first.active.career?.match.id).toBe('rated-draft');
  expect(Object.keys(first.journals)).toEqual([
    'rated-result',
    'practice-result',
    'rated-draft',
  ]);
  expect(first.history).toHaveLength(2);

  await storage.resetMode('career');
  const second = await createCareerStorage(backend).load();
  expect(second.active.career).toBeNull();
  expect(second.history.map(record => record.id)).toEqual(['practice-result']);
  expect(Object.keys(second.journals)).toEqual(['practice-result']);
});
