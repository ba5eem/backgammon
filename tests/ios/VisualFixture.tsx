/**
 * Non-shipping Metro entry for screenshots when XCTest cannot drive the
 * simulator. It uses production views with synthetic, isolated state.
 */
import React from 'react';
import { AppRegistry, ScrollView, Settings, StyleSheet } from 'react-native';
import {
  initialWindowMetrics,
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';
import { createTournament } from '../../src/career/tournaments';
import {
  applyCareerResult,
  type MatchRecord,
} from '../../src/career/progression';
import { applyMatch, createMatch } from '../../src/game/match';
import { roster } from '../../src/opponents/roster';
import { CareerShell } from '../../src/ui/career/CareerShell';
import { OpponentSetup } from '../../src/ui/career/OpponentLibrary';
import { TournamentScreen } from '../../src/ui/career/TournamentScreen';
import { MatchScreen } from '../../src/ui/match/MatchScreen';
import {
  PreferencesProvider,
  usePreferences,
} from '../../src/ui/preferences/PreferencesProvider';
import { SettingsScreen } from '../../src/ui/preferences/SettingsScreen';
import {
  boardThemes,
  defaultPreferences,
  savePreferences,
  type BoardTheme,
} from '../../src/ui/preferences/preferences';

const noop = () => {};
const opponent = roster[22];
const active = { career: null, practice: null };
const tournament = createTournament('club', 'visual-club', 1795770000000);
const history = [true, true, false, true, true].reduce<MatchRecord[]>(
  (records, won, index) =>
    applyCareerResult(records, {
      id: `visual-${index}`,
      mode: 'career',
      opponent: index % 2 ? opponent : roster[30],
      winner: won ? 'player' : 'opponent',
      score: { player: won ? 5 : 3, opponent: won ? 3 : 5 },
      games: 5,
      endedAt: 1795690000000 + index * 600000,
      resigned: false,
    }),
  [],
);
const board = applyMatch(
  createMatch('visual', 5, opponent.id, opponent.strength),
  {
    type: 'game',
    action: { type: 'roll', dice: [3, 1] },
  },
);

function Screen() {
  const { app } = usePreferences();
  const selected = Settings.get('matchroom.visualFixture');
  if (selected === 'settings')
    return <SettingsScreen onBack={noop} diagnostic={() => 'Visual fixture'} />;
  if (selected === 'tournament')
    return (
      <TournamentScreen
        tournaments={[tournament]}
        initialTournamentId={tournament.id}
        onBack={noop}
        onCreate={noop}
        onPlay={noop}
      />
    );
  if (selected === 'profile')
    return (
      <SafeAreaView
        style={[styles.profile, { backgroundColor: app.background }]}
      >
        <ScrollView contentContainerStyle={styles.profileContent}>
          <OpponentSetup
            opponent={opponent}
            mode="career"
            length={5}
            strength={opponent.strength}
            active={active}
            setMode={noop}
            setLength={noop}
            setStrength={noop}
            onResume={noop}
            onStart={noop}
            onBack={noop}
          />
        </ScrollView>
      </SafeAreaView>
    );
  if (selected === 'board')
    return (
      <MatchScreen
        storage={{ load: async () => board, save: async () => {} }}
        onExit={noop}
      />
    );
  const page =
    selected === 'opponents' || selected === 'stats'
      ? selected
      : selected === 'result'
      ? 'history'
      : 'home';
  return (
    <CareerShell
      initialPage={page}
      initialMatchId={selected === 'result' ? history.at(-1)?.id : undefined}
      active={active}
      onResume={noop}
      onStart={noop}
      onResign={noop}
      history={history}
      reviews={{}}
      onOpenSettings={noop}
      onOpenTournaments={noop}
    />
  );
}

function VisualFixture() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <PreferencesProvider>
        <Screen />
      </PreferencesProvider>
    </SafeAreaProvider>
  );
}

AppRegistry.registerComponent('Backgammon', () => VisualFixture);

const styles = StyleSheet.create({
  profile: { flex: 1 },
  profileContent: { padding: 16 },
});

const fixtureAppearance = Settings.get('matchroom.fixtureAppearance');
const fixtureTheme = Settings.get('matchroom.fixtureTheme');
if (fixtureAppearance === 'light' || fixtureAppearance === 'dark') {
  savePreferences(Settings, {
    ...defaultPreferences,
    appearance: fixtureAppearance,
    boardTheme:
      typeof fixtureTheme === 'string' &&
      Object.hasOwn(boardThemes, fixtureTheme)
        ? (fixtureTheme as BoardTheme)
        : defaultPreferences.boardTheme,
  });
}
