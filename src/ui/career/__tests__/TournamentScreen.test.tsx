import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { TournamentScreen } from '../TournamentScreen';
import {
  attachTournamentMatch,
  createTournament,
  currentTournamentOpponent,
} from '../../../career/tournaments';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

test('opens a restored bracket and continues the pending rated match', async () => {
  const tournament = attachTournamentMatch(
    createTournament('club', 'club-one', 1578000000000),
    'match-one',
  );
  const opponent = currentTournamentOpponent(tournament)!;
  const onPlay = jest.fn();
  const onCreate = jest.fn();
  let view!: ReactTestRenderer;
  await act(async () => {
    view = create(
      <TournamentScreen
        tournaments={[tournament]}
        onPlay={onPlay}
        onBack={() => {}}
        onCreate={onCreate}
      />,
    );
  });
  const button = (id: string) =>
    view.root.findAll(
      node =>
        node.props.testID === id && typeof node.props.onPress === 'function',
    )[0].props;
  await act(async () => button('tournament-create-grand').onPress());
  expect(onCreate).toHaveBeenCalledWith('grand');
  await act(async () => button('tournament-open-club-one').onPress());
  expect(JSON.stringify(view.toJSON())).toContain(opponent.name);
  expect(JSON.stringify(view.toJSON())).toContain('Simulated result');
  expect(JSON.stringify(view.toJSON())).toContain('Continue round');
  await act(async () => button('tournament-play').onPress());
  expect(onPlay).toHaveBeenCalledWith(tournament.id);
  await act(async () => view.unmount());
});
