import {
  boardThemes,
  defaultPreferences,
  readPreferences,
  savePreferences,
  selectPalette,
} from '../src/ui/preferences/preferences';

test('round trips independent settings through the persistent store', () => {
  let saved: unknown;
  const store = {
    get: () => saved,
    set: (values: Record<string, unknown>) => {
      [saved] = Object.values(values);
    },
  };
  const preferences = {
    ...defaultPreferences,
    appearance: 'light' as const,
    boardTheme: 'walnut' as const,
    animation: 'fast' as const,
    favoriteIds: ['flint-v1'],
  };
  savePreferences(store, preferences);
  expect(readPreferences(store)).toEqual(preferences);
  expect(
    readPreferences({ ...store, get: () => '{"animation":"broken"}' }),
  ).toEqual(defaultPreferences);
});

test('board palettes remain independent of app appearance', () => {
  for (const theme of Object.keys(
    boardThemes,
  ) as (keyof typeof boardThemes)[]) {
    const light = selectPalette('light', theme);
    const dark = selectPalette('dark', theme);
    expect(light.board).toEqual(dark.board);
    expect(light.app.background).not.toBe(dark.app.background);
    expect(light.board.player).not.toBe(light.board.opponent);
  }
});

test('defaults to a guided roster and restores the setting to show all opponents', () => {
  let value: unknown;
  const store = {
    get: () => value,
    set: (values: Record<string, unknown>) => {
      [value] = Object.values(values);
    },
  };
  expect(readPreferences(store).showAllOpponents).toBe(false);
  savePreferences(store, { ...defaultPreferences, showAllOpponents: true });
  expect(readPreferences(store).showAllOpponents).toBe(true);
});

test('wood themes retain their own finishes and two contrasting checker colors', () => {
  const woods = ['classic', 'honeyOak', 'walnut', 'rosewood'] as const;
  const finishes = woods.map(boardTheme => {
    const restored = readPreferences({
      get: () => JSON.stringify({ boardTheme, appearance: 'dark' }),
      set: () => {},
    });
    expect(restored.boardTheme).toBe(boardTheme);
    const { board } = selectPalette(
      restored.appearance === 'dark' ? 'dark' : 'light',
      restored.boardTheme,
    );
    expect(board.wood).toEqual(
      expect.objectContaining({
        grain: expect.stringMatching(/^linear-gradient/),
      }),
    );
    expect(board.player).not.toBe(board.opponent);
    return board.wood?.grain;
  });
  expect(new Set(finishes).size).toBe(woods.length);
});
