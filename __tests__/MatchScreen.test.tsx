import React from 'react';
import {
  AccessibilityInfo,
  Alert,
  Animated,
  ScrollView,
  Settings,
  StyleSheet,
} from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { applyMatch, createMatch, type MatchState } from '../src/game/match';
import { startingBoard } from '../src/game/rules';
import { type Roll } from '../src/game/dice';
import { createActiveMatchStorage } from '../src/storage/activeMatch';
import { MatchScreen } from '../src/ui/match/MatchScreen';
import { PreferencesProvider } from '../src/ui/preferences/PreferencesProvider';
import {
  defaultPreferences,
  savePreferences,
} from '../src/ui/preferences/preferences';
import { applyAction, createGame } from '../src/game/state';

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
jest.mock('../specs/NativeBackgammonEngine', () => ({
  __esModule: true,
  default: { analyze: jest.fn() },
}));

jest.mock('../specs/NativeActiveMatchStorage', () => ({
  __esModule: true,
  default: { read: async () => null, write: async () => {} },
}));

const immediateMotion = { moveMs: 0, gapMs: 0 };
const playerRoll = (): Roll => [3, 1];
function fixtureStorage(match: MatchState = createMatch('test')) {
  let value: string | null = JSON.stringify({ version: 1, match });
  return createActiveMatchStorage({
    read: async () => value,
    write: async payload => {
      value = payload;
    },
  });
}

let view: ReactTestRenderer;
afterEach(async () => {
  if (view) await act(() => view.unmount());
});

function button(id: string) {
  const control = view.root.findAll(
    node =>
      node.props.testID === id && typeof node.props.onPress === 'function',
  )[0];
  if (!control) throw new Error(`Missing control: ${id}`);
  return control.props;
}

test('opens the standalone match setup and starts the requested length', async () => {
  await act(async () => {
    view = create(
      <MatchScreen
        storage={createActiveMatchStorage({
          read: async () => null,
          write: async () => {},
        })}
      />,
    );
  });
  expect(button('length-5').accessibilityState.selected).toBe(true);
  await act(async () => button('length-3').onPress());
  await act(async () => button('start-match').onPress());
  const target = view.root.findAllByProps({ testID: 'match-length' })[0];
  const game = view.root.findAllByProps({ testID: 'match-game-number' })[0];
  expect(target.props.children).toBe('To 3 points');
  expect(game.props.children).toBe('Game 1');
  expect(button('roll').accessibilityLabel).toBe('Opening roll');
  expect(button('point-6').accessibilityLabel).toContain('5 of your checkers');
});

test.each([
  { target: 1 as const, manualDice: false, rolls: 1 },
  { target: 5 as const, manualDice: false, rolls: 0 },
  { target: 1 as const, manualDice: true, rolls: 0 },
])(
  'auto-roll behavior before a $target-point turn with physical dice $manualDice',
  async ({ target, manualDice, rolls }) => {
    jest.useFakeTimers();
    savePreferences(Settings, { ...defaultPreferences, autoRoll: true });
    const roll = jest.fn(playerRoll);
    try {
      await act(async () => {
        view = create(
          <PreferencesProvider>
            <MatchScreen
              roll={roll}
              storage={fixtureStorage({
                ...createMatch('test', target),
                game: {
                  phase: 'roll',
                  board: startingBoard(),
                  side: 'player',
                  turn: 1,
                },
                ...(manualDice ? { manualDice: true } : {}),
              })}
            />
          </PreferencesProvider>,
        );
      });
      await act(async () => jest.advanceTimersByTime(240));
      expect(roll).toHaveBeenCalledTimes(rolls);
    } finally {
      savePreferences(Settings, defaultPreferences);
      jest.useRealTimers();
    }
  },
);

test('highlights legal destinations, ignores an invalid tap, and undoes the draft', async () => {
  await act(async () => {
    view = create(<MatchScreen roll={playerRoll} storage={fixtureStorage()} />);
  });
  await act(() => button('roll').onPress());
  await act(() => button('point-8').onPress());
  expect(button('point-5').accessibilityLabel).toContain('legal destination');
  expect(button('point-1').accessibilityLabel).not.toContain(
    'legal destination',
  );
  await act(() => button('point-1').onPress());
  expect(button('point-8').accessibilityLabel).toContain('3 of your checkers');

  await act(async () => {
    const tap = button('point-5').onPress;
    tap();
    tap();
  });
  expect(button('point-8').accessibilityLabel).toContain('2 of your checkers');
  expect(button('point-5').accessibilityLabel).toContain('1 of your checkers');
  expect(button('confirm').disabled).toBe(true);
  await act(() => button('undo').onPress());
  expect(button('point-8').accessibilityLabel).toContain('3 of your checkers');
  expect(button('undo').disabled).toBe(true);
});

test('shows a blocked turn as a pass with the board intact', async () => {
  const points = Array(24).fill(0);
  points[22] = points[23] = -2;
  const initialGame = applyAction(
    createGame({
      points,
      bar: { player: 1, opponent: 0 },
      off: { player: 14, opponent: 11 },
    }),
    { type: 'roll', dice: [2, 1] },
  );
  await act(async () => {
    view = create(
      <MatchScreen
        storage={fixtureStorage({
          ...createMatch('test', 1),
          game: initialGame,
        })}
        roll={playerRoll}
        motion={immediateMotion}
      />,
    );
  });
  expect(button('confirm')).toMatchObject({
    accessibilityLabel: 'Pass turn',
    disabled: false,
  });
  expect(button('bar-player').accessibilityLabel).toContain(
    '1 of your checkers',
  );
  expect(button('undo').disabled).toBe(true);
  await act(async () => button('confirm').onPress());
  expect(button('roll').accessibilityLabel).toBe('Roll dice');
  expect(button('bar-player').accessibilityLabel).toContain(
    '1 of your checkers',
  );
});

test('lets the player bear off the last checker and confirm the win', async () => {
  const points = Array(24).fill(0);
  points[0] = 1;
  points[23] = -1;
  const initialGame = applyAction(
    createGame({
      points,
      bar: { player: 0, opponent: 0 },
      off: { player: 14, opponent: 14 },
    }),
    { type: 'roll', dice: [2, 1] },
  );
  await act(async () => {
    view = create(
      <MatchScreen
        storage={fixtureStorage({
          ...createMatch('test', 1),
          game: initialGame,
        })}
      />,
    );
  });
  await act(() => button('point-1').onPress());
  expect(button('off-player').accessibilityLabel).toContain(
    'legal destination',
  );
  await act(() => button('off-player').onPress());
  expect(button('confirm').disabled).toBe(false);
  await act(() => button('confirm').onPress());
  expect(JSON.stringify(view.toJSON())).toContain('You win');
  expect(button('new-match').accessibilityLabel).toBe('New match');
});

test('resumes a pending AI offer and saves the cube when the player takes', async () => {
  const start: MatchState = {
    ...createMatch('offered', 5),
    game: { phase: 'roll', turn: 1, board: startingBoard(), side: 'opponent' },
  };
  const storage = fixtureStorage(
    applyMatch(start, { type: 'offer', side: 'opponent' }),
  );
  await act(async () => {
    view = create(
      <MatchScreen
        storage={storage}
        roll={playerRoll}
        motion={immediateMotion}
      />,
    );
  });
  expect(button('take').disabled).toBe(false);
  await act(async () => button('take').onPress());
  expect(await storage.load()).toMatchObject({
    offerBy: null,
    cube: { owner: 'player', value: 2 },
  });
});

test('does not replay or reroll a player action when its save is retried', async () => {
  const start = createMatch('retry', 1);
  let payload = JSON.stringify({ version: 1, match: start });
  const write = jest
    .fn()
    .mockRejectedValueOnce(new Error('disk error'))
    .mockImplementation(async value => {
      payload = value;
    });
  const storage = createActiveMatchStorage({
    read: async () => payload,
    write,
  });
  const roll = jest.fn(playerRoll);
  await act(async () => {
    view = create(<MatchScreen storage={storage} roll={roll} />);
  });
  await act(async () => button('roll').onPress());
  expect(await storage.load()).toEqual(start);
  await act(async () => button('retry-save').onPress());
  expect(roll).toHaveBeenCalledTimes(1);
  expect(await storage.load()).toMatchObject({
    game: { phase: 'move', dice: [3, 1] },
  });
});

test('resumes an opponent’s saved roll without rerolling', async () => {
  const loaded = applyMatch(createMatch('saved-ai', 1), {
    type: 'game',
    action: { type: 'roll', dice: [1, 5] },
  });
  const roll = jest.fn(playerRoll);
  const storage = fixtureStorage(loaded);
  await act(async () => {
    view = create(
      <MatchScreen storage={storage} roll={roll} motion={immediateMotion} />,
    );
  });
  expect(roll).not.toHaveBeenCalled();
  expect(button('roll').accessibilityLabel).toBe('Roll dice');
  expect(JSON.stringify(view.toJSON())).toContain('AI rolled 1–5');
  expect(await storage.load()).toMatchObject({
    game: { phase: 'roll', side: 'player' },
  });
});

test('automatically selects captured checkers, preserves a choice of entry and restores it on Undo', async () => {
  const points = Array(24).fill(0);
  points[16] = -15;
  points[5] = 14;
  const match = {
    ...createMatch('reentry', 1),
    game: {
      phase: 'roll' as const,
      side: 'player' as const,
      turn: 1,
      board: {
        points,
        bar: { player: 1, opponent: 0 },
        off: { player: 0, opponent: 0 },
      },
    },
  };
  await act(async () => {
    view = create(
      <MatchScreen storage={fixtureStorage(match)} roll={playerRoll} />,
    );
  });
  await act(async () => button('roll').onPress());
  expect(button('bar-player').accessibilityState.selected).toBe(true);
  expect(button('point-24').accessibilityLabel).toContain('legal destination');
  expect(button('point-22').accessibilityLabel).toContain('legal destination');
  await act(async () => button('point-22').onPress());
  expect(button('point-22').accessibilityLabel).toContain('1 of your checkers');
  expect(button('bar-player').accessibilityState.selected).toBe(false);
  await act(async () => button('undo').onPress());
  expect(button('bar-player').accessibilityState.selected).toBe(true);
  expect(button('point-24').accessibilityLabel).toContain('legal destination');
  expect(button('point-22').accessibilityLabel).toContain('legal destination');
});

test('requires a destination tap even when only one legal bar entry remains', async () => {
  const points = Array(24).fill(0);
  points[21] = -2;
  points[16] = -13;
  points[5] = 14;
  const match = {
    ...createMatch('one-entry', 1),
    game: {
      phase: 'roll' as const,
      side: 'player' as const,
      turn: 1,
      board: {
        points,
        bar: { player: 1, opponent: 0 },
        off: { player: 0, opponent: 0 },
      },
    },
  };
  const storage = fixtureStorage(match);
  await act(async () => {
    view = create(<MatchScreen storage={storage} roll={playerRoll} />);
  });
  await act(async () => button('roll').onPress());
  expect(button('point-24').accessibilityLabel).toContain('legal destination');
  expect(button('point-22').accessibilityLabel).not.toContain(
    'legal destination',
  );
  expect(await storage.load()).toMatchObject({
    game: { phase: 'move', steps: [], board: { bar: { player: 1 } } },
  });
  await act(async () => button('point-24').onPress());
  expect(await storage.load()).toMatchObject({
    game: { steps: [{ from: 'bar', to: 24 }] },
  });
});

test('Reduce Motion shows the dice and landing cue without animating the checker', async () => {
  jest.useFakeTimers();
  jest
    .mocked(AccessibilityInfo.isReduceMotionEnabled)
    .mockResolvedValueOnce(true);
  const animation = jest.spyOn(Animated, 'timing');
  try {
    const match = applyMatch(createMatch('reduce-motion', 1), {
      type: 'game',
      action: { type: 'roll', dice: [1, 5] },
    });
    await act(async () => {
      view = create(<MatchScreen storage={fixtureStorage(match)} />);
    });
    expect(
      view.root.findAllByProps({ accessibilityLabel: 'Die 5, available' })
        .length,
    ).toBeGreaterThan(0);
    await act(() => jest.advanceTimersByTimeAsync(719));
    expect(
      view.root.findAllByProps({ accessibilityHint: 'Open Sage landed here' }),
    ).toHaveLength(0);
    await act(() => jest.advanceTimersByTimeAsync(1500));
    expect(button('roll').accessibilityLabel).toBe('Roll dice');
    expect(animation).not.toHaveBeenCalled();
    expect(
      view.root.findAllByProps({
        accessibilityHint: 'Open Sage landed here',
      }).length,
    ).toBeGreaterThan(0);
  } finally {
    animation.mockRestore();
    jest.useRealTimers();
  }
});

test('uses a fixed gameplay viewport without a scroll container', async () => {
  await act(async () => {
    view = create(<MatchScreen storage={fixtureStorage()} />);
  });
  expect(
    view.root.findAllByProps({ testID: 'gameplay-viewport' }).length,
  ).toBeGreaterThan(0);
  expect(view.root.findAllByType(ScrollView)).toHaveLength(0);
  expect(view.root.findAllByProps({ testID: 'haptics' })).toHaveLength(0);
  const slot = view.root.findAll(
    node =>
      node.props.testID === 'board-slot' &&
      typeof node.props.onLayout === 'function',
  )[0];
  const size = () => {
    const board = view.root.findAllByProps({ testID: 'backgammon-board' })[0];
    return StyleSheet.flatten(board.props.style).width;
  };
  await act(async () =>
    slot.props.onLayout({
      nativeEvent: { layout: { width: 369, height: 300 } },
    }),
  );
  expect(size()).toBe(369);
  await act(async () =>
    slot.props.onLayout({
      nativeEvent: { layout: { width: 300, height: 145 } },
    }),
  );
  expect(size()).toBe(290);
});

test('waits for the motion preference before starting a resumed AI checker turn', async () => {
  jest.useFakeTimers();
  let resolvePreference = (_: boolean) => {};
  jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockImplementationOnce(
    () =>
      new Promise(resolve => {
        resolvePreference = resolve;
      }),
  );
  const animation = jest.spyOn(Animated, 'timing');
  try {
    const match = applyMatch(createMatch('motion-pending', 1), {
      type: 'game',
      action: { type: 'roll', dice: [1, 5] },
    });
    const storage = fixtureStorage(match);
    await act(async () => {
      view = create(<MatchScreen storage={storage} />);
    });
    expect(await storage.load()).toEqual(match);
    expect(animation).not.toHaveBeenCalled();
    await act(async () => {
      resolvePreference(false);
    });
    await act(() => jest.advanceTimersByTimeAsync(719));
    expect(
      view.root.findAllByProps({ testID: 'ai-checker-flight' }),
    ).toHaveLength(0);
    await act(() => jest.advanceTimersByTimeAsync(1));
    expect(
      view.root.findAllByProps({ testID: 'ai-checker-flight' }).length,
    ).toBeGreaterThan(0);
    expect(animation).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ duration: 750, useNativeDriver: true }),
    );
  } finally {
    animation.mockRestore();
    jest.useRealTimers();
  }
});

test('reserves the dice and action space as a double rolls over to the player', async () => {
  jest.useFakeTimers();
  try {
    const initial = {
      ...createMatch('steady-board', 1),
      game: {
        phase: 'roll' as const,
        side: 'opponent' as const,
        turn: 1,
        board: startingBoard(),
      },
    };
    const storage = fixtureStorage(initial);
    await act(async () => {
      view = create(<MatchScreen storage={storage} roll={() => [6, 6]} />);
    });
    const slot = (id: string) =>
      StyleSheet.flatten(
        view.root.findAllByProps({ testID: id })[0].props.style,
      );
    const dice = slot('turn-dice-slot');
    const actions = slot('turn-action-slot');
    expect(dice).toMatchObject({ width: 150 });
    expect(actions.height).toBeGreaterThanOrEqual(46);
    expect(
      view.root.findAll(
        node =>
          typeof node.type === 'string' &&
          node.props.accessibilityLabel === 'Die 6, available',
      ),
    ).toHaveLength(4);
    expect(view.root.findAllByProps({ testID: 'roll' })).toHaveLength(0);
    // Each pass lets React mount an overlay before its native animation starts.
    for (let frame = 0; frame < 6; frame += 1) {
      await act(() => jest.runAllTimersAsync());
    }
    expect(button('roll').accessibilityLabel).toBe('Roll dice');
    expect(slot('turn-dice-slot')).toEqual(dice);
    expect(slot('turn-action-slot')).toEqual(actions);
    expect(
      view.root.findAllByProps({ accessibilityLabel: 'Die 6, available' }),
    ).toHaveLength(0);
  } finally {
    jest.useRealTimers();
  }
});

test('persists a selected pilot personality and restores it with the match', async () => {
  let payload: string | null = null;
  const storage = createActiveMatchStorage({
    read: async () => payload,
    write: async snapshot => {
      payload = snapshot;
    },
  });
  await act(async () => {
    view = create(<MatchScreen storage={storage} />);
  });
  await act(async () => button('opponent-flint-v1').onPress());
  expect(button('opponent-flint-v1').accessibilityState.selected).toBe(true);
  await act(async () => button('start-match').onPress());
  expect(await storage.load()).toMatchObject({ profileId: 'flint-v1' });
  await act(async () => view.unmount());
  await act(async () => {
    view = create(<MatchScreen storage={storage} />);
  });
  expect(
    view.root.findAllByProps({ accessibilityLabel: 'Flint, 0' }).length,
  ).toBeGreaterThan(0);
  expect(button('roll').accessibilityLabel).toBe('Opening roll');
});

test('physical dice advance Practice with the entered roll', async () => {
  const roll = jest.fn(playerRoll);
  const storage = fixtureStorage({
    ...createMatch('physical', 1),
    manualDice: true,
  });
  await act(async () => {
    view = create(<MatchScreen storage={storage} roll={roll} practice />);
  });
  await act(async () => button('roll').onPress());
  await act(async () => button('manual-0-4').onPress());
  await act(async () => button('manual-1-2').onPress());
  await act(async () => button('manual-submit').onPress());
  expect(roll).not.toHaveBeenCalled();
  expect((await storage.load())?.game).toMatchObject({
    phase: 'move',
    dice: [4, 2],
  });
});

test('the second local player gets a turn without calling the AI', async () => {
  const storage = fixtureStorage(createMatch('local', 1));
  const roll = jest.fn(() => [1, 6] as Roll);
  await act(async () => {
    view = create(
      <MatchScreen
        storage={storage}
        localNames={{ player: 'Jay', opponent: 'Sam' }}
        roll={roll}
      />,
    );
  });
  await act(async () => button('roll').onPress());
  expect(roll).toHaveBeenCalledTimes(1);
  expect((await storage.load())?.game).toMatchObject({
    phase: 'move',
    side: 'opponent',
    steps: [],
  });
  expect(JSON.stringify(view.toJSON())).toContain('Sam’s turn');
  expect(
    view.root.findAllByProps({ testID: 'confirm' }).length,
  ).toBeGreaterThan(0);
});

test('labels a double as an offer and raises the cube only when accepted', async () => {
  await act(async () => {
    view = create(
      <MatchScreen
        storage={fixtureStorage({
          ...createMatch('local-cube', 5),
          game: {
            phase: 'roll',
            board: startingBoard(),
            side: 'player',
            turn: 1,
          },
        })}
        localNames={{ player: 'First player', opponent: 'Second player' }}
      />,
    );
  });
  const actionSlot = () =>
    StyleSheet.flatten(
      view.root.findAllByProps({ testID: 'turn-action-slot' })[0].props.style,
    );
  const initialSlot = actionSlot();
  expect(button('double').accessibilityLabel).toBe('Offer double');
  expect(button('double').accessibilityHint).toContain('from 1 to 2');
  await act(async () => button('double').onPress());
  expect(JSON.stringify(view.toJSON())).toContain('Double offered');
  expect(actionSlot()).toEqual(initialSlot);
  expect(
    view.root.findAllByProps({ testID: 'cube-status' })[0].props.children,
  ).toBe('Cube 1 · Centered');
  await act(async () => button('take').onPress());
  expect(
    view.root.findAllByProps({ testID: 'cube-status' })[0].props.children,
  ).toBe('Cube 2 · Second player’s');
  expect(JSON.stringify(view.toJSON())).toContain(
    'Second player accepted the double',
  );
  expect(actionSlot()).toEqual(initialSlot);
});

test('shows and plays a legal four-die route on the selected checker in one tap', async () => {
  const initial = createMatch('shortcut', 1);
  const storage = fixtureStorage({
    ...initial,
    game: { phase: 'roll', board: initial.game.board, side: 'player', turn: 1 },
  });
  await act(async () => {
    view = create(<MatchScreen storage={storage} roll={() => [1, 1]} />);
  });
  await act(async () => button('roll').onPress());
  await act(async () => button('point-24').onPress());
  for (const point of [23, 22, 21, 20]) {
    expect(button(`point-${point}`).accessibilityLabel).toContain(
      'legal destination',
    );
  }
  await act(async () => button('point-20').onPress());
  expect(await storage.load()).toMatchObject({
    game: {
      steps: [
        { from: 24, to: 23, die: 1 },
        { from: 23, to: 22, die: 1 },
        { from: 22, to: 21, die: 1 },
        { from: 21, to: 20, die: 1 },
      ],
    },
  });
  expect(button('confirm').disabled).toBe(false);
});

test('fast playback holds the AI dice and uses a visible checker flight', async () => {
  jest.useFakeTimers();
  savePreferences(Settings, { ...defaultPreferences, animation: 'fast' });
  const animation = jest.spyOn(Animated, 'timing');
  try {
    const match = applyMatch(createMatch('fast-visible', 1), {
      type: 'game',
      action: { type: 'roll', dice: [1, 5] },
    });
    await act(async () => {
      view = create(
        <PreferencesProvider>
          <MatchScreen storage={fixtureStorage(match)} />
        </PreferencesProvider>,
      );
    });
    await act(() => jest.advanceTimersByTimeAsync(579));
    expect(
      view.root.findAllByProps({ accessibilityLabel: 'Die 5, available' })
        .length,
    ).toBeGreaterThan(0);
    expect(
      view.root.findAllByProps({ testID: 'ai-checker-flight' }),
    ).toHaveLength(0);
    await act(() => jest.advanceTimersByTimeAsync(1));
    expect(
      view.root.findAllByProps({ testID: 'ai-checker-flight' }).length,
    ).toBeGreaterThan(0);
    expect(animation).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ duration: 510, useNativeDriver: true }),
    );
  } finally {
    animation.mockRestore();
    savePreferences(Settings, defaultPreferences);
    jest.useRealTimers();
  }
});

test('can change a named opponent’s pace in Match options and restore Settings', async () => {
  jest.useFakeTimers();
  const menu = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const animation = jest.spyOn(Animated, 'timing');
  const match = createMatch('pace-override', 1, 'flint-v1', 0.55);
  const choose = async (label: string) => {
    const choice = menu.mock.lastCall?.[2]?.find(item => item.text === label);
    expect(choice?.onPress).toBeDefined();
    await act(async () => choice?.onPress?.());
  };
  const options = () =>
    view.root.findAll(
      node =>
        node.props.accessibilityLabel === 'Match options' &&
        typeof node.props.onPress === 'function',
    )[0];
  try {
    await act(async () => {
      view = create(
        <MatchScreen storage={fixtureStorage(match)} roll={() => [1, 5]} />,
      );
    });
    await act(async () => options().props.onPress());
    await choose('AI pace');
    await choose('Slower');
    expect(JSON.stringify(view.toJSON())).toContain('Options · Slower');
    await act(async () => button('roll').onPress());
    await act(() => jest.advanceTimersByTimeAsync(1600));
    expect(
      animation.mock.calls.some(([, config]) => (config.duration ?? 0) >= 1100),
    ).toBe(true);
    await act(async () => options().props.onPress());
    await choose('AI pace');
    await choose('Use Settings');
    expect(JSON.stringify(view.toJSON())).not.toContain('Options · Slower');
  } finally {
    menu.mockRestore();
    animation.mockRestore();
    jest.useRealTimers();
  }
});

test('marks dice beyond the legal number of moves as blocked and keeps used dice distinct', async () => {
  const initial = createMatch('two-moves', 1);
  const points = Array<number>(24).fill(0);
  points[0] = 2;
  points[23] = -15;
  const board = {
    points,
    bar: { player: 0, opponent: 0 },
    off: { player: 13, opponent: 0 },
  };
  await act(async () => {
    view = create(
      <MatchScreen
        storage={fixtureStorage({
          ...initial,
          game: { phase: 'roll', board, side: 'player', turn: 1 },
        })}
        roll={() => [1, 1]}
      />,
    );
  });
  const labels = () =>
    view.root
      .findAll(
        node =>
          typeof node.type === 'string' &&
          /^Die 1, /.test(node.props.accessibilityLabel ?? ''),
      )
      .map(node => node.props.accessibilityLabel);
  await act(async () => button('roll').onPress());
  expect(labels()).toEqual([
    'Die 1, available',
    'Die 1, available',
    'Die 1, blocked',
    'Die 1, blocked',
  ]);
  await act(async () => button('point-1').onPress());
  await act(async () => button('off-player').onPress());
  expect(labels()).toEqual([
    'Die 1, used',
    'Die 1, available',
    'Die 1, blocked',
    'Die 1, blocked',
  ]);
  await act(async () => button('undo').onPress());
  expect(labels()).toEqual([
    'Die 1, available',
    'Die 1, available',
    'Die 1, blocked',
    'Die 1, blocked',
  ]);
});

test('shows the declining player and the points awarded when an offer is passed', async () => {
  const match = createMatch('double-passed', 5);
  const storage = fixtureStorage({
    ...match,
    game: { phase: 'roll', board: match.game.board, side: 'player', turn: 1 },
  });
  await act(async () => {
    view = create(
      <MatchScreen
        storage={storage}
        localNames={{ player: 'Lea', opponent: 'Ari' }}
      />,
    );
  });
  await act(async () => button('double').onPress());
  await act(async () => button('drop').onPress());
  expect(JSON.stringify(view.toJSON())).toContain(
    'Ari declined the double. 1 point awarded.',
  );
  expect(await storage.load()).toMatchObject({
    score: { player: 1, opponent: 0 },
  });
});
