import React from 'react';
import { Share } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { applyMatch, createMatch, type MatchAction } from '../src/game/match';
import { createJournal, recordJournal } from '../src/game/matchJournal';
import { DiceStatisticsScreen } from '../src/ui/journal/DiceStatisticsScreen';
import { ReplayScreen } from '../src/ui/journal/ReplayScreen';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

const initial = createMatch('replay-screen', 1);
const action: MatchAction = {
  type: 'game',
  action: { type: 'roll', dice: [3, 1] },
};
const resulting = applyMatch(initial, action);
const opponent = { id: 'flint-v1', name: 'Flint', rating: 1200, tier: 0 };
const journal = recordJournal(
  createJournal('career', opponent, initial, true),
  initial,
  resulting,
  10,
  [action],
  'rng',
);

let view: ReactTestRenderer;
afterEach(async () => {
  if (view) await act(() => view.unmount());
  jest.restoreAllMocks();
});

function control(label: string) {
  return view.root.find(
    node =>
      node.props.label === label && typeof node.props.onPress === 'function',
  );
}

test('replays recorded actions in both directions and exports the original data', async () => {
  const share = jest
    .spyOn(Share, 'share')
    .mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
  const original = JSON.stringify(journal);
  await act(async () => {
    view = create(<ReplayScreen journal={journal} onBack={() => {}} />);
  });
  const label = () =>
    view.root.findAllByProps({ testID: 'replay-step' })[0].props.children;
  expect(label()).toBe('Match started');
  await act(() => control('Next').props.onPress());
  expect(label()).toBe('Rolled 3–1');
  await act(() => control('Previous').props.onPress());
  expect(label()).toBe('Match started');
  await act(() => control('Export replay').props.onPress());
  expect(JSON.parse(share.mock.calls[0][0].message ?? '{}')).toMatchObject({
    format: 'matchroom-replay',
    version: 1,
    journal,
  });
  expect(JSON.stringify(journal)).toBe(original);
});

test('shows individual opening dice separately from ordinary doubles', async () => {
  await act(async () => {
    view = create(
      <DiceStatisticsScreen journals={{ replay: journal }} onBack={() => {}} />,
    );
  });
  const count = () =>
    view.root
      .findAllByProps({ testID: 'dice-sample-size' })[0]
      .props.children.join('');
  expect(count()).toBe('1 roll observed · 2 individual dice');
  await act(() => control('AI dice').props.onPress());
  expect(count()).toBe('1 roll observed · 1 individual die');
  expect(
    view.root
      .findAllByProps({ testID: 'recorded-roll' })[0]
      .props.children.join(''),
  ).toBe('Opening · 3–1');
});
