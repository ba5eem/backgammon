import React from 'react';
import {
  Clipboard,
  Linking,
  NativeModules,
  Settings,
  Share,
} from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { releaseSupport } from '../src/ui/preferences/supportConfig';
import { SettingsScreen } from '../src/ui/preferences/SettingsScreen';
import { PreferencesProvider } from '../src/ui/preferences/PreferencesProvider';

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
const diagnostic = jest.fn(() => 'OS: local test');

beforeEach(() => diagnostic.mockClear());
afterEach(async () => {
  await act(async () => view.unmount());
  jest.restoreAllMocks();
});

function control(label: string, handler = 'onPress') {
  return view.root.find(
    node =>
      typeof node.props[handler] === 'function' &&
      (node.props.accessibilityLabel === label ||
        node.props.children?.props?.children === label),
  );
}

async function tap(label: string) {
  await act(async () => control(label).props.onPress());
}

test('previews authored feedback and includes diagnostics only after explicit consent', async () => {
  const share = jest
    .spyOn(Share, 'share')
    .mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
  await act(async () => {
    view = create(<SettingsScreen onBack={() => {}} diagnostic={diagnostic} />);
  });
  await tap('Feedback');
  await tap('Report a bug');
  await act(async () =>
    control('Feedback message', 'onChangeText').props.onChangeText(
      'The cube label overlaps.',
    ),
  );
  await tap('Preview feedback');
  expect(JSON.stringify(view.toJSON())).toContain('The cube label overlaps.');
  expect(diagnostic).not.toHaveBeenCalled();
  expect(share).not.toHaveBeenCalled();
  await tap('Open share sheet');
  expect(share).toHaveBeenLastCalledWith({
    message: 'Report a bug · Backgammon\n\nThe cube label overlaps.',
  });

  await tap('Edit feedback');
  await act(async () =>
    control('Include local diagnostics', 'onValueChange').props.onValueChange(
      true,
    ),
  );
  await tap('Preview feedback');
  expect(JSON.stringify(view.toJSON())).toContain('OS: local test');
  expect(diagnostic).toHaveBeenCalledTimes(1);
  await tap('Open share sheet');
  expect(share).toHaveBeenLastCalledWith({
    message: expect.stringContaining(
      'Backgammon 1.0 (build 1)\nOS: local test',
    ),
  });
  expect(diagnostic).toHaveBeenCalledTimes(1);
});

test('uses configured Mail and shares the same preview if Mail is unavailable', async () => {
  const address = 'contact@example.invalid';
  const openURL = jest
    .spyOn(Linking, 'openURL')
    .mockRejectedValue(new Error('Mail unavailable'));
  const share = jest
    .spyOn(Share, 'share')
    .mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
  await act(async () => {
    view = create(
      <SettingsScreen
        onBack={() => {}}
        diagnostic={diagnostic}
        releaseConfig={{ supportEmail: address }}
      />,
    );
  });
  await tap('Feedback');
  await tap('Request a feature');
  await act(async () =>
    control('Feedback message', 'onChangeText').props.onChangeText(
      'Board markers & more.',
    ),
  );
  await tap('Preview feedback');
  await tap('Open email draft');
  expect(openURL).toHaveBeenCalledWith(
    expect.stringContaining('mailto:contact@example.invalid?subject='),
  );
  expect(openURL.mock.calls[0][0]).toContain('Board%20markers%20%26%20more.');
  expect(share).toHaveBeenCalledWith({
    message: 'Request a feature · Backgammon\n\nBoard markers & more.',
  });
  expect(diagnostic).not.toHaveBeenCalled();
});

test('shows release build and privacy information and keeps unset payment and review affordances hidden', async () => {
  const training = jest.fn();
  await act(async () => {
    view = create(
      <SettingsScreen
        onBack={() => {}}
        diagnostic={diagnostic}
        onTraining={training}
      />,
    );
  });
  await tap('Training');
  expect(training).toHaveBeenCalledTimes(1);
  expect(control('Drag checkers', 'onValueChange').props.value).toBe(true);
  await tap('About and privacy');
  expect(JSON.stringify(view.toJSON())).toContain('Version 1.0 · Build 1');
  expect(JSON.stringify(view.toJSON())).toContain('Privacy');
  await tap('Back');
  await tap('Support development');
  const screen = JSON.stringify(view.toJSON());
  expect(screen).toContain('Share Backgammon');
  expect(screen).not.toContain('Rate on the App Store');
  expect(screen).not.toContain('Bitcoin receiving address');
});

test('restores appearance, board theme and explicitly opted-in haptics after remount', async () => {
  const render = () => (
    <PreferencesProvider>
      <SettingsScreen onBack={() => {}} diagnostic={diagnostic} />
    </PreferencesProvider>
  );
  Settings.set({ 'matchroom.preferences.v1': null });
  try {
    await act(async () => {
      view = create(render());
    });
    expect(control('Haptic feedback', 'onValueChange').props.value).toBe(false);
    await tap('Dark');
    await tap('Walnut');
    await act(async () =>
      control('Haptic feedback', 'onValueChange').props.onValueChange(true),
    );
    await act(async () => view.unmount());
    await act(async () => {
      view = create(render());
    });
    expect(control('Dark').props.accessibilityState.selected).toBe(true);
    expect(control('Haptic feedback', 'onValueChange').props.value).toBe(true);
    expect(
      JSON.parse(Settings.get('matchroom.preferences.v1') as string).boardTheme,
    ).toBe('walnut');
  } finally {
    Settings.set({ 'matchroom.preferences.v1': null });
  }
});

test('validates a selected backup before confirming replacement and allows cancellation', async () => {
  const restore = jest.fn(async () => {});
  const onPickBackup = jest.fn(async () => ({
    summary: '4 Career matches · 1 tournament',
    restore,
  }));
  await act(async () => {
    view = create(
      <SettingsScreen
        onBack={() => {}}
        diagnostic={diagnostic}
        onPickBackup={onPickBackup}
      />,
    );
  });
  await tap('Transfer or reset Career');
  await tap('Restore backup file');
  expect(JSON.stringify(view.toJSON())).toContain('4 Career matches');
  expect(restore).not.toHaveBeenCalled();
  await tap('Cancel restore');
  expect(restore).not.toHaveBeenCalled();
  await tap('Restore backup file');
  await tap('Replace local progress');
  expect(restore).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(view.toJSON())).toContain('Backup restored.');
});

test('keeps transfer with local data below the other Settings sections', async () => {
  await act(async () => {
    view = create(
      <SettingsScreen
        onBack={() => {}}
        diagnostic={diagnostic}
        onExportBackup={async () => false}
      />,
    );
  });
  const screen = JSON.stringify(view.toJSON());
  expect(screen.indexOf('Transfer or reset Career')).toBeGreaterThan(
    screen.indexOf('Local data'),
  );
});

test('customizes the local profile and keeps the selected picture after reopening', async () => {
  const key = 'matchroom.preferences.v1';
  Settings.set({ [key]: null });
  NativeModules.MatchroomProfilePhoto = {
    choose: jest.fn(async () => '/9j/4AAQ'),
  };
  const render = () => (
    <PreferencesProvider>
      <SettingsScreen onBack={() => {}} diagnostic={diagnostic} />
    </PreferencesProvider>
  );
  try {
    await act(async () => {
      view = create(render());
    });
    await tap('My Profile');
    await tap('Comet avatar');
    expect(control('Comet avatar').props.accessibilityState.selected).toBe(
      true,
    );
    await tap('Choose photo');
    expect(control('Remove photo').props.disabled).toBe(false);
    await act(async () => view.unmount());
    await act(async () => {
      view = create(render());
    });
    await tap('My Profile');
    expect(JSON.stringify(view.toJSON())).toContain(
      'data:image/jpeg;base64,/9j/4AAQ',
    );
    await tap('Remove photo');
    expect(control('Default avatar').props.accessibilityState.selected).toBe(
      true,
    );
  } finally {
    delete NativeModules.MatchroomProfilePhoto;
    Settings.set({ [key]: null });
  }
});

test('returns from About to the previous settings scroll offset', async () => {
  await act(async () => {
    view = create(<SettingsScreen onBack={() => {}} diagnostic={diagnostic} />);
  });
  const settingsList = () =>
    view.root.findAllByProps({ testID: 'settings-list' })[0];
  await act(async () =>
    settingsList().props.onScroll({
      nativeEvent: { contentOffset: { y: 610 } },
    }),
  );
  await tap('About and privacy');
  await tap('Back');
  expect(settingsList().props.contentOffset).toEqual({ x: 0, y: 610 });
});

test('shows the supplied receiving address and QR when Bitcoin support is enabled', async () => {
  const copy = jest.spyOn(Clipboard, 'setString').mockImplementation(() => {});
  await act(async () => {
    view = create(
      <SettingsScreen
        onBack={() => {}}
        diagnostic={diagnostic}
        releaseConfig={{
          bitcoin: { ...releaseSupport.bitcoin, enabled: true },
        }}
      />,
    );
  });
  await tap('Support development');
  expect(
    view.root.findAllByProps({
      accessibilityLabel: 'QR code for Bitcoin receiving address',
    }).length,
  ).toBeGreaterThan(0);
  await tap('Copy Bitcoin address');
  expect(copy).toHaveBeenCalledWith(
    'bc1qaaswjgntre0aersxzmcdfqnspmzhgufwa3f4aa',
  );
});

test('introduces the developer and opens both hiring links from About', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  open.mockClear();
  await act(async () => {
    view = create(<SettingsScreen onBack={() => {}} diagnostic={diagnostic} />);
  });
  await tap('About and privacy');
  const content = JSON.stringify(view.toJSON());
  expect(content).toContain('About the developer');
  expect(content).toContain('open to software engineering roles');
  await tap('Connect with Baseem on LinkedIn');
  await tap('See how Cyclebyte built Matchroom');
  expect(open.mock.calls).toEqual([
    ['https://www.linkedin.com/in/bmissaghi/'],
    ['https://matchroom.cyclebyte.dev/engineering'],
  ]);
});

test('opens the privacy, support and dataset license links from About', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  open.mockClear();
  await act(async () => {
    view = create(<SettingsScreen onBack={() => {}} diagnostic={diagnostic} />);
  });
  await tap('About and privacy');
  await tap('Privacy Policy');
  await tap('Matchroom Support');
  await tap('Arkadium dataset license');

  expect(open.mock.calls).toEqual([
    ['https://matchroom.cyclebyte.dev/privacy'],
    ['https://matchroom.cyclebyte.dev/support'],
    ['https://creativecommons.org/licenses/by/4.0/'],
  ]);
});

test('keeps offline privacy text available when the public policy cannot open', async () => {
  jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('Offline'));
  await act(async () => {
    view = create(<SettingsScreen onBack={() => {}} diagnostic={diagnostic} />);
  });
  await tap('About and privacy');
  await tap('Privacy Policy');

  const content = JSON.stringify(view.toJSON());
  expect(content).toContain('Could not open the link.');
  expect(content).toContain('career and match records locally');
});

test('the default native Support panel exposes no Bitcoin contribution controls', async () => {
  await act(async () => {
    view = create(<SettingsScreen onBack={() => {}} diagnostic={diagnostic} />);
  });
  await tap('Support development');

  const content = JSON.stringify(view.toJSON());
  expect(content).not.toContain('Bitcoin');
  expect(content).not.toContain('Copy Bitcoin address');
});
