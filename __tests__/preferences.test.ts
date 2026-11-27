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
