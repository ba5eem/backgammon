import React from 'react';
import { Alert, FlatList, Settings } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { CareerShell, type CareerShellProps } from '../CareerShell';
import { createMatch } from '../../../game/match';
import { roster } from '../../../opponents/roster';
import { applyCareerResult } from '../../../career/progression';
import { PreferencesProvider } from '../../preferences/PreferencesProvider';
import {
  defaultPreferences,
  savePreferences,
} from '../../preferences/preferences';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
jest.mock(
  'react-native/src/private/specs_DEPRECATED/modules/NativeSettingsManager',
  () => ({
    __esModule: true,
    default: { getConstants: () => ({ settings: {} }), setValues: jest.fn() },
  }),
);

let view: ReactTestRenderer;
afterEach(async () => {
  await act(async () => view?.unmount());
});

function control(id: string) {
  const node = view.root.findAll(
    element =>
      element.props.testID === id &&
      typeof element.props.onPress === 'function',
  )[0];
  if (!node) throw new Error(`Missing control ${id}`);
  return node.props;
}

async function render(
  props: Partial<CareerShellProps> = {},
  withPreferences = false,
) {
  await act(async () => {
    const shell = (
      <CareerShell
        active={{ career: null, practice: null }}
        history={[]}
        reviews={{}}
        onResume={jest.fn()}
        onStart={jest.fn()}
        onResign={jest.fn()}
        {...props}
      />
    );
    view = create(
      withPreferences ? (
        <PreferencesProvider>{shell}</PreferencesProvider>
      ) : (
        shell
      ),
    );
  });
}

function displayedOpponents() {
  const rows: ((typeof roster)[number] | null)[] =
    view.root.findByType(FlatList).props.data;
  return rows.filter(item => item !== null);
}

test('starts at the suggested tier and reveals the full roster immediately', async () => {
  await render({ initialPage: 'opponents' });
  expect(displayedOpponents()).toEqual(roster.filter(item => item.tier === 1));
  await act(async () => control('show-all-opponents').onPress());
  expect(displayedOpponents()).toEqual(roster);
});

test.each([0, 28, 55, 78, 100] as const)(
  'filters the roster to the existing %i percent preset',
  async percent => {
    await render({ initialPage: 'opponents' });
    await act(async () => control(`opponent-strength-${percent}`).onPress());
    const matching = roster.filter(item => item.strength === percent / 100);
    expect(matching).not.toHaveLength(0);
    expect(displayedOpponents()).toEqual(matching);
  },
);

test('explains the six Matchroom rating bands in Career Stats', async () => {
  await render({ initialPage: 'stats' });
  await act(async () => control('toggle-rating-bands').onPress());
  for (const label of [
    'Novice',
    'Apprentice',
    'Club Player',
    'Contender',
    'Advanced',
    'Expert',
  ]) {
    expect(hasText(label)).toBe(true);
  }
});

test('honors persisted full-roster preference on first opening', async () => {
  savePreferences(Settings, { ...defaultPreferences, showAllOpponents: true });
  try {
    await render({ initialPage: 'opponents' }, true);
    expect(displayedOpponents()).toEqual(roster);
    await act(async () => control('show-guided-opponents').onPress());
    expect(displayedOpponents()).toEqual(
      roster.filter(item => item.tier === 1),
    );
  } finally {
    savePreferences(Settings, defaultPreferences);
  }
});

test('resumes career and practice from separate Home controls', async () => {
  const onResume = jest.fn();
  await render({
    active: {
      career: createMatch('career', 5, roster[0].id),
      practice: createMatch('practice'),
    },
    onResume,
  });
  await act(async () => control('resume-career').onPress());
  await act(async () => control('resume-practice').onPress());
  expect(onResume.mock.calls).toEqual([['career'], ['practice']]);
});

test('sets practice options independently of rated play and preserves the original engine', async () => {
  const onStart = jest.fn();
  await render({ initialPage: 'opponents', onStart });
  await act(async () => control('opponent-open-sage').onPress());
  await act(async () => control('length-7').onPress());
  expect(
    view.root.findAllByProps({ testID: 'strength-increase' }),
  ).toHaveLength(0);
  await act(async () => control('start-selected-match').onPress());
  expect(onStart).toHaveBeenCalledWith('practice', 7, undefined, 1);
});

test('a new rated challenge uses the opponent’s fixed five-point format', async () => {
  const onStart = jest.fn();
  const opponent = roster.find(item => item.tier === 0);
  if (!opponent) throw new Error('Missing unlocked opponent');
  await render({ initialPage: 'opponents', onStart });
  await act(async () => control('show-all-opponents').onPress());
  await act(async () => control(`opponent-${opponent.id}`).onPress());
  const profile = JSON.stringify(view.toJSON());
  expect(profile).toContain(opponent.scouting.title);
  expect(profile).toContain(opponent.scouting.counterplay);
  await act(async () => control('start-selected-match').onPress());
  expect(onStart).toHaveBeenCalledWith(
    'career',
    5,
    opponent.id,
    opponent.strength,
  );
});

test('lets a new player pick an Expert opponent in Career or Practice', async () => {
  const expert = roster.at(-1)!;
  const onStart = jest.fn();
  await render({ initialPage: 'opponents', onStart });
  const search = view.root.findAll(
    node =>
      node.props.testID === 'search-opponents' &&
      typeof node.props.onChangeText === 'function',
  )[0];
  await act(async () => search.props.onChangeText(expert.profile.title));
  expect(displayedOpponents()).toEqual([expert]);
  await act(async () => control(`opponent-${expert.id}`).onPress());
  await act(async () => control('start-selected-match').onPress());
  expect(onStart).toHaveBeenLastCalledWith(
    'career',
    5,
    expert.id,
    expert.strength,
  );
  await act(async () => control('mode-practice').onPress());
  await act(async () => control('length-3').onPress());
  await act(async () => control('start-selected-match').onPress());
  expect(onStart).toHaveBeenLastCalledWith(
    'practice',
    3,
    expert.id,
    expert.strength,
  );
});

test('a nemesis opens a rated rematch directly from Career rivalries', async () => {
  const opponent = roster.at(-1)!;
  const history = Array.from({ length: 4 }).reduce<CareerShellProps['history']>(
    (records, _, index) =>
      applyCareerResult(records, {
        id: `loss-${index}`,
        mode: 'career',
        opponent,
        winner: 'opponent',
        score: { player: 3, opponent: 5 },
        games: 4,
        endedAt: index + 1,
        resigned: false,
      }),
    [],
  );
  const onStart = jest.fn();
  await render({ history, onStart });
  await act(async () => control('career-rivalries').onPress());
  expect(hasText('Nemesis')).toBe(true);
  await act(async () => control(`rival-rematch-${opponent.id}`).onPress());
  await act(async () => control('start-selected-match').onPress());
  expect(onStart).toHaveBeenLastCalledWith(
    'career',
    5,
    opponent.id,
    opponent.strength,
  );
});

test('resignation requires an explicit destructive confirmation', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const onResign = jest.fn();
  try {
    await render({
      active: { career: createMatch('career'), practice: null },
      onResign,
    });
    await act(async () => control('resign-career').onPress());
    expect(onResign).not.toHaveBeenCalled();
    const destructive = alert.mock.calls[0][2]?.find(
      button => button.style === 'destructive',
    );
    expect(destructive).toBeDefined();
    await act(async () => destructive?.onPress?.());
    expect(onResign).toHaveBeenCalledWith('career');
  } finally {
    alert.mockRestore();
  }
});

test('touching a fictional practice slider chooses an exact percentage', async () => {
  const onStart = jest.fn();
  const opponent = roster.find(item => item.tier === 0);
  if (!opponent) throw new Error('Missing unlocked opponent');
  await render({ initialPage: 'opponents', onStart });
  await act(async () => control('show-all-opponents').onPress());
  await act(async () => control(`opponent-${opponent.id}`).onPress());
  await act(async () => control('mode-practice').onPress());
  const track = view.root.findAll(
    element =>
      element.props.testID === 'difficulty-track' &&
      typeof element.props.onResponderGrant === 'function',
  )[0].props;
  await act(async () =>
    track.onLayout({ nativeEvent: { layout: { width: 116 } } }),
  );
  const measured = view.root.findAll(
    element =>
      element.props.testID === 'difficulty-track' &&
      typeof element.props.onResponderGrant === 'function',
  )[0].props;
  await act(async () =>
    measured.onResponderGrant({ nativeEvent: { locationX: 45 } }),
  );
  await act(async () => control('start-selected-match').onPress());
  expect(onStart).toHaveBeenCalledWith('practice', 5, opponent.id, 0.37);
});

test('labels legacy dates and pending local analysis in match review', async () => {
  const record = {
    id: 'legacy',
    mode: 'practice' as const,
    opponentId: 'open-sage',
    opponentName: 'Open Sage',
    opponentTier: 0,
    winner: 'player' as const,
    score: { player: 5, opponent: 1 },
    games: 3,
    endedAt: 0,
    resigned: false,
  };
  await render({
    initialPage: 'history',
    history: [record],
    pendingReviewIds: [record.id],
  });
  expect(hasText('Earlier match')).toBe(true);
  await act(async () => control('match-review-legacy').onPress());
  expect(hasText('Analyzing decisions on this device')).toBe(true);
});

function hasText(query: string) {
  return (
    view.root.findAll(node =>
      [node.props.children]
        .flat()
        .some(child => typeof child === 'string' && child.includes(query)),
    ).length > 0
  );
}
