import { matchroom } from '../match/palette';

export type Palette = { [Key in keyof typeof matchroom]: string };
export const appearances = ['system', 'light', 'dark'] as const;
export const animationSpeeds = ['slow', 'normal', 'fast', 'instant'] as const;
export const boardThemes = {
  classic: 'Classic Wood',
  walnut: 'Walnut',
  obsidian: 'Obsidian',
  ivory: 'Ivory',
  chrome: 'Chrome',
  monochrome: 'Monochrome',
  accessible: 'Colorblind-friendly',
} as const;

export type Appearance = (typeof appearances)[number];
export type BoardTheme = keyof typeof boardThemes;
export type AnimationSpeed = (typeof animationSpeeds)[number];
export type Preferences = {
  appearance: Appearance;
  boardTheme: BoardTheme;
  animation: AnimationSpeed;
  favoriteIds: string[];
  reducedMotion: boolean;
  autoRoll: boolean;
  autoForced: boolean;
  autoConfirm: boolean;
  pipCount: boolean;
  pointNumbers: boolean;
  legalMoves: boolean;
  lastMove: boolean;
  reverseBoard: boolean;
  practiceManualDice: boolean;
  dragMoves: boolean;
  diceSound: boolean;
  checkerSound: boolean;
  completionSound: boolean;
  haptics: boolean;
};

export const defaultPreferences: Preferences = {
  appearance: 'system',
  boardTheme: 'obsidian',
  animation: 'normal',
  favoriteIds: [],
  reducedMotion: false,
  autoRoll: false,
  autoForced: false,
  autoConfirm: false,
  pipCount: false,
  pointNumbers: true,
  legalMoves: true,
  lastMove: true,
  reverseBoard: false,
  practiceManualDice: false,
  dragMoves: true,
  diceSound: false,
  checkerSound: false,
  completionSound: false,
  haptics: false,
};

type PreferenceStore = {
  get(key: string): unknown;
  set(values: Record<string, unknown>): void;
};
const key = 'matchroom.preferences.v1';

export function readPreferences(store: PreferenceStore): Preferences {
  try {
    const value = store.get(key);
    if (typeof value !== 'string') return defaultPreferences;
    const saved = JSON.parse(value);
    if (!saved || typeof saved !== 'object') return defaultPreferences;
    const result = { ...defaultPreferences };
    if (appearances.includes(saved.appearance))
      result.appearance = saved.appearance;
    if (Object.hasOwn(boardThemes, saved.boardTheme))
      result.boardTheme = saved.boardTheme;
    if (animationSpeeds.includes(saved.animation))
      result.animation = saved.animation;
    if (Array.isArray(saved.favoriteIds)) {
      result.favoriteIds = [
        ...new Set<string>(
          saved.favoriteIds.filter((id: unknown) => typeof id === 'string'),
        ),
      ].slice(0, 100);
    }
    for (const field of [
      'reducedMotion',
      'autoRoll',
      'autoForced',
      'autoConfirm',
      'pipCount',
      'pointNumbers',
      'legalMoves',
      'lastMove',
      'reverseBoard',
      'practiceManualDice',
      'dragMoves',
      'diceSound',
      'checkerSound',
      'completionSound',
      'haptics',
    ] as const) {
      if (typeof saved[field] === 'boolean') result[field] = saved[field];
    }
    return result;
  } catch {
    return defaultPreferences;
  }
}

export function savePreferences(
  store: PreferenceStore,
  preferences: Preferences,
) {
  store.set({ [key]: JSON.stringify(preferences) });
}

const light: Palette = {
  ...matchroom,
  background: '#F4F5F0',
  panel: '#FFFFFF',
  rail: '#E8ECE6',
  line: '#A9B4AE',
  text: '#162724',
  muted: '#4E6059',
  accent: '#086A60',
  accentInk: '#FFFFFF',
  highlight: '#D1E9E2',
  opponentRim: '#6F400F',
};

const boards: Record<BoardTheme, Palette> = {
  obsidian: matchroom,
  classic: {
    ...matchroom,
    panel: '#4B3024',
    rail: '#3E261C',
    line: '#926649',
    pointDark: '#664332',
    pointLight: '#A06E48',
    opponent: '#EDAB5F',
    opponentRim: '#FFDEAA',
    muted: '#F7DBC0',
  },
  walnut: {
    ...matchroom,
    panel: '#2B1714',
    rail: '#34211B',
    line: '#6C4C3D',
    pointDark: '#492C24',
    pointLight: '#79564A',
    player: '#F7E4C6',
    opponent: '#CA604B',
    opponentRim: '#FFB29A',
    muted: '#E7C7B5',
  },
  ivory: {
    ...light,
    panel: '#F3E8D0',
    rail: '#E9D9B7',
    line: '#A79A77',
    pointDark: '#9B8865',
    pointLight: '#DBCAA5',
    player: '#FFFBEF',
    opponent: '#473A58',
    opponentRim: '#211628',
    opponentInk: '#FFFFFF',
  },
  chrome: {
    ...matchroom,
    panel: '#303C48',
    rail: '#425562',
    line: '#879BAB',
    pointDark: '#4E6375',
    pointLight: '#79888E',
    player: '#F4FCFF',
    opponent: '#A04566',
    opponentRim: '#FFBBD7',
    opponentInk: '#FFFFFF',
    muted: '#F1F4F5',
  },
  monochrome: {
    ...matchroom,
    panel: '#222222',
    rail: '#141414',
    line: '#636363',
    pointDark: '#383838',
    pointLight: '#5A5A5A',
    player: '#FFFFFF',
    opponent: '#171717',
    opponentRim: '#E0E0E0',
    opponentInk: '#FFFFFF',
    accent: '#EAEAEA',
    accentInk: '#101010',
    highlight: '#555555',
  },
  accessible: {
    ...matchroom,
    panel: '#183149',
    rail: '#0C2537',
    line: '#67849A',
    pointDark: '#25445B',
    pointLight: '#4A6077',
    player: '#F5F5F5',
    opponent: '#FFAD3D',
    opponentRim: '#FFF1CC',
    accent: '#BCEBFF',
    accentInk: '#081E31',
    highlight: '#386378',
  },
};

export function selectPalette(appearance: 'light' | 'dark', theme: BoardTheme) {
  return {
    app: appearance === 'light' ? light : matchroom,
    board: boards[theme],
  };
}
