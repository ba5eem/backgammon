import { matchroom } from '../match/palette';
import {
  isProfilePhoto,
  playerEmblems,
  type PlayerPicture,
} from '../portraits/playerPicture';

export type Palette = { [Key in keyof typeof matchroom]: string };
export type BoardPalette = Palette & { wood?: { grain: string; bar: string } };
export const appearances = ['system', 'light', 'dark'] as const;
export const animationSpeeds = ['slow', 'normal', 'fast', 'instant'] as const;
export const boardThemes = {
  classic: 'Classic Wood',
  honeyOak: 'Honey Oak',
  walnut: 'Walnut',
  rosewood: 'Rosewood',
  obsidian: 'Obsidian',
  ivory: 'Ivory',
  chrome: 'Chrome',
  monochrome: 'Monochrome',
  accessible: 'Colorblind-friendly',
} as const;

export const animationSpeedLabels = {
  slow: 'Slower',
  normal: 'Natural',
  fast: 'Faster',
  instant: 'Instant',
} as const;

export type Appearance = (typeof appearances)[number];
export type BoardTheme = keyof typeof boardThemes;
export type AnimationSpeed = (typeof animationSpeeds)[number];
export type Preferences = {
  appearance: Appearance;
  playerPicture: PlayerPicture;
  boardTheme: BoardTheme;
  animation: AnimationSpeed;
  favoriteIds: string[];
  showAllOpponents: boolean;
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
  playerPicture: { kind: 'emblem', name: 'Default' },
  boardTheme: 'obsidian',
  animation: 'normal',
  favoriteIds: [],
  showAllOpponents: false,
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
    const picture = saved.playerPicture;
    if (
      picture?.kind === 'emblem' &&
      Object.hasOwn(playerEmblems, picture.name)
    )
      result.playerPicture = { kind: 'emblem', name: picture.name };
    if (picture?.kind === 'photo' && isProfilePhoto(picture.jpeg))
      result.playerPicture = { kind: 'photo', jpeg: picture.jpeg };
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
      'showAllOpponents',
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

const classicWood: BoardPalette = {
  ...matchroom,
  panel: '#DFAD7A',
  rail: '#D4A16F',
  line: '#986039',
  pointDark: '#A96A43',
  pointLight: '#C18A5E',
  text: '#29180E',
  muted: '#302016',
  accent: '#16483F',
  accentInk: '#F7F4EA',
  highlight: '#ECD5A9',
  player: '#F5EBDC',
  opponent: '#222625',
  opponentRim: '#514239',
  opponentInk: '#FFF7E9',
  wood: {
    grain:
      'linear-gradient(89deg, #DEAB79, #E7BA87 9%, #DDA674 15%, #E5B581 24%, #E0AC7B 31%, #E9BC8A 46%, #DFAD79 56%, #E8B885 68%, #DEAB78 75%, #E9BE8B 90%, #DDA675)',
    bar: '#CA945E',
  },
};

const boards: Record<BoardTheme, BoardPalette> = {
  obsidian: matchroom,
  classic: classicWood,
  honeyOak: {
    ...classicWood,
    panel: '#E8C78D',
    rail: '#DFBA7B',
    line: '#9A6F39',
    pointDark: '#AD7840',
    pointLight: '#CA9B61',
    player: '#FFFAEA',
    opponent: '#31241D',
    wood: {
      grain:
        'linear-gradient(89deg, #E9C58A, #F2D7A5 8%, #E7BE7D 14%, #EFD19C 24%, #EBC58B 39%, #F1D4A1 54%, #E6BE80 64%, #F0D19A 76%, #E7BE7D 88%, #EFCF95)',
      bar: '#D6AC6E',
    },
  },
  walnut: {
    ...matchroom,
    panel: '#66442F',
    rail: '#523622',
    line: '#A5744F',
    pointDark: '#43291E',
    pointLight: '#946343',
    player: '#F7E4C6',
    opponent: '#252928',
    opponentRim: '#998476',
    opponentInk: '#FFF4E0',
    muted: '#FFF1DD',
    wood: {
      grain:
        'linear-gradient(89deg, #66432D, #775239 11%, #65402C 19%, #745039 29%, #694631 44%, #775139 57%, #65422F 73%, #77523A 88%, #65432F)',
      bar: '#553924',
    },
  },
  rosewood: {
    ...matchroom,
    panel: '#784241',
    rail: '#593131',
    line: '#B17A65',
    pointDark: '#512B30',
    pointLight: '#A06452',
    muted: '#FFF0DD',
    player: '#F9EBDC',
    opponent: '#30252D',
    opponentRim: '#997682',
    opponentInk: '#FFF4E6',
    wood: {
      grain:
        'linear-gradient(89deg, #7B4544, #8B514B 12%, #794342 23%, #884B47 33%, #7D4346 46%, #915552 55%, #7C4243 70%, #925652 83%, #794243)',
      bar: '#673636',
    },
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
