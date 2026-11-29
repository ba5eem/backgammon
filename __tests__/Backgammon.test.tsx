import React from 'react';
import { Alert } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { Backgammon } from '../App';
import { createMatch } from '../src/game/match';
import { createCareerStorage } from '../src/storage/careerStorage';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
jest.mock('../specs/NativeActiveMatchStorage', () => ({
  __esModule: true,
  default: { read: async () => null, write: async () => {} },
}));
jest.mock('../specs/NativeBackgammonEngine', () => ({
  __esModule: true,
  default: { analyze: jest.fn() },
}));
jest.mock(
  'react-native/src/private/specs_DEPRECATED/modules/NativeSettingsManager',
  () => ({
    __esModule: true,
    default: { getConstants: () => ({ settings: {} }), setValues: jest.fn() },
  }),
);

test('Home resumes a migrated match and returns without replacing either save', async () => {
  const legacy = createMatch('legacy-match', 3, 'flint-v1');
  let payload = JSON.stringify({ version: 1, match: legacy });
  const storage = createCareerStorage({
    read: async () => payload,
    write: async value => {
      payload = value;
    },
  });
  const opponent = { id: 'flint-v1', name: 'Flint', rating: 1200, tier: 0 };
  await storage.start(
    'career',
    createMatch('rated-match', 5, opponent.id, 0.55),
    opponent,
  );
  let view!: ReactTestRenderer;
  await act(async () => {
    view = create(<Backgammon storage={storage} />);
  });
  function control(id: string) {
    const match = view.root.findAll(
      node =>
        node.props.testID === id && typeof node.props.onPress === 'function',
    )[0];
    if (!match) throw new Error(`Missing control ${id}`);
    return match;
  }
  await act(async () => control('resume-practice').props.onPress());
  expect(
    view.root.findAllByProps({ testID: 'gameplay-viewport' }).length,
  ).toBeGreaterThan(0);
  expect(
    view.root.findAllByProps({ accessibilityLabel: 'Flint, 0' }).length,
  ).toBeGreaterThan(0);
  await act(async () => control('match-home').props.onPress());
  await act(async () => control('resume-career').props.onPress());
  await act(async () => control('match-home').props.onPress());
  expect((await storage.load()).active).toMatchObject({
    practice: { match: legacy },
    career: { match: { id: 'rated-match', strength: 0.55 } },
  });
  await act(async () => view.unmount());
});

test('shows the storage failure and Retry reopens the existing match', async () => {
  const read = jest
    .fn()
    .mockRejectedValueOnce(
      Object.assign(new Error('Local database was busy.'), {
        code: 'MATCH_STORAGE_BUSY',
      }),
    )
    .mockResolvedValueOnce(
      JSON.stringify({
        version: 1,
        match: createMatch('saved', 3, 'flint-v1'),
      }),
    );
  const write = jest.fn(async () => {});
  const storage = createCareerStorage({ read, write });
  let view!: ReactTestRenderer;
  await act(async () => {
    view = create(<Backgammon storage={storage} />);
  });
  expect(JSON.stringify(view.toJSON())).toContain('Local database was busy.');
  const retry = view.root.findAll(
    node =>
      node.props.testID === 'retry-career-load' &&
      typeof node.props.onPress === 'function',
  )[0];
  await act(async () => {
    retry.props.onPress();
  });
  expect(read).toHaveBeenCalledTimes(2);
  expect(
    view.root.findAllByProps({ testID: 'resume-practice' }).length,
  ).toBeGreaterThan(0);
  expect(write).not.toHaveBeenCalled();
  await act(async () => view.unmount());
});

test('restores a tournament result and consumes its rated Career match exactly once', async () => {
  const confirmation = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  let payload: string | null = null;
  const backend = {
    read: async () => payload,
    write: async (snapshot: string) => {
      payload = snapshot;
    },
  };
  const storage = createCareerStorage(backend);
  let view!: ReactTestRenderer;
  const tournament = async () => (await storage.load()).tournaments[0];
  async function tap(id: string) {
    const control = view.root.findAll(
      node =>
        node.props.testID === id && typeof node.props.onPress === 'function',
    )[0];
    if (!control) throw new Error(`Missing control ${id}`);
    await act(async () => control.props.onPress());
  }
  try {
    await act(async () => {
      view = create(<Backgammon storage={storage} />);
    });
    await tap('career-tournaments');
    await tap('tournament-create-club');
    await tap(`tournament-open-${(await tournament()).id}`);
    await tap('tournament-play');
    const pending = (await tournament()).currentMatchId;
    expect((await storage.load()).active.career?.match.id).toBe(pending);
    await act(async () => view.unmount());

    const restored = createCareerStorage(backend);
    await act(async () => {
      view = create(<Backgammon storage={restored} />);
    });
    await tap('resign-career');
    const confirm = confirmation.mock.lastCall?.[2]?.find(
      button => button.style === 'destructive',
    );
    expect(confirm).toBeDefined();
    await act(async () => confirm?.onPress?.());
    expect((await restored.load()).tournaments[0]).toMatchObject({
      status: 'lost',
    });
    expect((await restored.load()).history.map(record => record.id)).toEqual([
      pending,
    ]);
  } finally {
    await act(async () => view?.unmount());
    confirmation.mockRestore();
  }
});


test('opens Insights from Home and returns after starting the suggested drill', async () => {
  const storage = createCareerStorage({ read: async () => null, write: async () => {} });
  let view!: ReactTestRenderer;
  await act(async () => { view = create(<Backgammon storage={storage} />); });
  const open = view.root.findAllByProps({ testID: 'open-insights' }).find(node => typeof node.props.onPress === 'function');
  await act(async () => open!.props.onPress());
  expect(JSON.stringify(view.toJSON())).toContain('Decision quality');
  const lesson = view.root.findAllByProps({ label: 'Start with 3–1' }).find(node => typeof node.props.onPress === 'function');
  await act(async () => lesson!.props.onPress());
  expect(JSON.stringify(view.toJSON())).toContain('Move toward point 1');
  const back = view.root.findAllByProps({ label: 'Back' }).find(node => typeof node.props.onPress === 'function');
  await act(async () => back!.props.onPress());
  expect(JSON.stringify(view.toJSON())).toContain('Decision quality');
  await act(async () => view.unmount());
});
