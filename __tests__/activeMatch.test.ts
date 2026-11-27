import { applyMatch, createMatch } from '../src/game/match';
import { createActiveMatchStorage } from '../src/storage/activeMatch';

test('round-trips draft moves and rolls, pending offers, and a scored game exactly once', async () => {
  let payload: string | null = null;
  const backend = {
    read: async () => payload,
    write: async (value: string) => {
      payload = value;
    },
  };
  const save = createActiveMatchStorage(backend);
  let match = applyMatch(createMatch('stable'), {
    type: 'game',
    action: { type: 'roll', dice: [3, 1] },
  });
  match = applyMatch(match, {
    type: 'game',
    action: { type: 'move', from: 8, to: 5 },
  });
  await save.save(match);
  let loaded = await createActiveMatchStorage(backend).load();
  expect(loaded).toEqual(match);
  if (!loaded) throw new Error('Missing draft');
  const undone = applyMatch(loaded, { type: 'game', action: { type: 'undo' } });
  expect(undone.game).toMatchObject({ phase: 'move', dice: [3, 1], steps: [] });

  match = applyMatch(match, {
    type: 'game',
    action: { type: 'move', from: 6, to: 5 },
  });
  match = applyMatch(match, { type: 'game', action: { type: 'confirm' } });
  match = applyMatch(match, { type: 'offer', side: 'opponent' });
  await save.save(match);
  loaded = await createActiveMatchStorage(backend).load();
  expect(loaded).toMatchObject({
    offerBy: 'opponent',
    game: { phase: 'roll', side: 'opponent' },
  });
  if (!loaded) throw new Error('Missing offer');
  const scored = applyMatch(loaded, { type: 'drop', side: 'player' });
  await save.save(scored);
  const resumed = await createActiveMatchStorage(backend).load();
  expect(resumed).toEqual(scored);
  if (!resumed) throw new Error('Missing result');
  expect(applyMatch(resumed, { type: 'drop', side: 'player' })).toBe(resumed);
  expect(applyMatch(resumed, { type: 'next-game' })).toMatchObject({
    gameNumber: 2,
    score: { opponent: 1, player: 0 },
  });
});

test('preserves a saved opponent roll and rejects unknown versions and malformed positions', async () => {
  const match = applyMatch(createMatch('stable'), {
    type: 'game',
    action: { type: 'roll', dice: [1, 6] },
  });
  const read = jest.fn<Promise<string | null>, []>();
  const store = createActiveMatchStorage({ read, write: async () => {} });
  read.mockResolvedValueOnce(JSON.stringify({ version: 1, match }));
  expect(await store.load()).toMatchObject({
    game: { side: 'opponent', dice: [1, 6] },
  });
  read.mockResolvedValueOnce(JSON.stringify({ version: 99, match }));
  await expect(store.load()).rejects.toThrow('version');
  read.mockResolvedValueOnce('{"version":1,"match":{"game":{"phase":"move"}}}');
  await expect(store.load()).rejects.toThrow('invalid');
});

test('serializes saves and allows a later write after a failure', async () => {
  let release: (error: Error) => void = () => {};
  const write = jest
    .fn()
    .mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          release = reject;
        }),
    )
    .mockResolvedValueOnce(undefined);
  const store = createActiveMatchStorage({ read: async () => null, write });
  const first = store.save(createMatch('first'));
  const second = store.save(createMatch('second'));
  await Promise.resolve();
  expect(write).toHaveBeenCalledTimes(1);
  release(new Error('disk write failed'));
  await expect(first).rejects.toThrow('disk write failed');
  await second;
  expect(JSON.parse(write.mock.calls[1][0])).toMatchObject({
    version: 1,
    match: { id: 'second' },
  });
});

test('rejects a draft whose saved die cannot produce its recorded move', async () => {
  const rolled = applyMatch(createMatch('draft'), {
    type: 'game',
    action: { type: 'roll', dice: [3, 1] },
  });
  const draft = applyMatch(rolled, {
    type: 'game',
    action: { type: 'move', from: 8, to: 5 },
  });
  if (draft.game.phase !== 'move') throw new Error('Expected a draft move');
  const corrupt = {
    ...draft,
    game: { ...draft.game, steps: [{ from: 8, to: 5, die: 1 }] },
  };
  const store = createActiveMatchStorage({
    read: async () => JSON.stringify({ version: 1, match: corrupt }),
    write: async () => {},
  });
  await expect(store.load()).rejects.toThrow('invalid');
});
