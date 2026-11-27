import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  currentTournamentOpponent,
  playerEntrant,
  tournamentFormats,
  type Tournament,
  type TournamentKind,
} from '../../career/tournaments';
import { getRosterOpponent, tierNames } from '../../opponents/roster';
import { OpponentAvatar } from '../portraits/OpponentAvatar';
import { usePreferences } from '../preferences/PreferencesProvider';
import { Action, useUi } from './components';

type Props = {
  tournaments: readonly Tournament[];
  onBack: () => void;
  onCreate: (kind: TournamentKind) => void;
  onPlay: (id: string) => void;
  busy?: boolean;
  error?: string;
  initialTournamentId?: string;
};

const statusLabel = {
  active: 'In progress',
  lost: 'Eliminated',
  won: 'Champion',
};

function name(id: string) {
  return id === playerEntrant
    ? 'You'
    : getRosterOpponent(id)?.name ?? 'Opponent';
}

function title(kind: TournamentKind) {
  return tournamentFormats.find(format => format.id === kind)!.title;
}

export function TournamentScreen({
  tournaments,
  onBack,
  onCreate,
  onPlay,
  busy,
  error,
  initialTournamentId,
}: Props) {
  const ui = useUi();
  const [selectedId, select] = useState(initialTournamentId);
  const selected = tournaments.find(item => item.id === selectedId);
  const [round, setRound] = useState<number>();
  const { app } = usePreferences();
  const backgroundColor = app.background;
  const currentRound = selected
    ? Math.min(round ?? selected.rounds.length - 1, selected.rounds.length - 1)
    : 0;
  const opponent = selected && currentTournamentOpponent(selected);
  const events = [...tournaments].reverse();
  const champions = events.filter(item => item.status === 'won').length;

  return (
    <SafeAreaView style={[s.safe, { backgroundColor }]}>
      <ScrollView contentContainerStyle={s.page}>
        <Action
          label={selected ? '← Tournaments' : '← Career'}
          onPress={() => {
            if (selected) select(undefined);
            else onBack();
          }}
          secondary
        />
        <Text accessibilityRole="header" style={ui.heading}>
          {selected ? title(selected.kind) : 'Tournaments'}
        </Text>
        {error && (
          <Text accessibilityRole="alert" style={ui.body}>
            {error}
          </Text>
        )}
        {selected ? (
          <>
            <View style={ui.panel}>
              <Text accessibilityRole="header" style={ui.title}>
                {statusLabel[selected.status]}
              </Text>
              <Text style={ui.muted}>
                {selected.kind === 'gauntlet'
                  ? 'Five opponents in increasing difficulty'
                  : `${selected.entrants.length} entrants · Single elimination`}
              </Text>
              {opponent && (
                <>
                  <View style={ui.row}>
                    <OpponentAvatar opponentId={opponent.id} size={48} />
                    <View style={ui.stretch}>
                      <Text style={ui.body}>{opponent.name}</Text>
                      <Text style={ui.tag}>
                        {tierNames[opponent.tier]} · Five-point rated match
                      </Text>
                    </View>
                  </View>
                  <Action
                    label={
                      selected.currentMatchId
                        ? 'Continue round'
                        : 'Play next round'
                    }
                    onPress={() => onPlay(selected.id)}
                    testID="tournament-play"
                    disabled={busy}
                  />
                </>
              )}
              {selected.champion && (
                <Text style={ui.body}>
                  Champion · {name(selected.champion)}
                </Text>
              )}
            </View>
            <View style={ui.panel}>
              <Text accessibilityRole="header" style={ui.title}>
                {selected.kind === 'gauntlet' ? 'Gauntlet rounds' : 'Bracket'}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={ui.row}>
                  {selected.rounds.map((_, index) => (
                    <Action
                      key={index}
                      label={`Round ${index + 1}`}
                      secondary
                      selected={currentRound === index}
                      onPress={() => setRound(index)}
                    />
                  ))}
                </View>
              </ScrollView>
              <Text style={ui.muted}>
                Computer match results are simulated from calibrated tier
                reference ratings.
              </Text>
              {selected.rounds[currentRound].map(pair => (
                <View key={pair.left} style={s.pair}>
                  {[pair.left, pair.right].map(id => (
                    <View key={id} style={[ui.row, ui.between]}>
                      <View style={[ui.row, ui.stretch]}>
                        {id !== playerEntrant && (
                          <OpponentAvatar opponentId={id} size={28} />
                        )}
                        <Text style={ui.body}>{name(id)}</Text>
                      </View>
                      {pair.winner === id && (
                        <Text style={[ui.tag, ui.accent]}>Won</Text>
                      )}
                    </View>
                  ))}
                  <Text style={ui.tag}>
                    {pair.simulated
                      ? 'Simulated result'
                      : pair.score
                      ? `Played · ${pair.score.player}–${pair.score.opponent}`
                      : 'Awaiting play'}
                  </Text>
                </View>
              ))}
            </View>
          </>
        ) : (
          <>
            <View style={ui.panel}>
              <Text style={ui.body}>
                All events are free to enter. Your own matches use the standard
                five-point Career format.
              </Text>
              {champions > 0 && (
                <Text style={[ui.tag, ui.accent]}>Trophies · {champions}</Text>
              )}
            </View>
            {events.length > 0 && (
              <View style={ui.panel}>
                <Text accessibilityRole="header" style={ui.title}>
                  Your events
                </Text>
                {events.map(event => (
                  <Action
                    key={event.id}
                    label={`${title(event.kind)} · ${
                      statusLabel[event.status]
                    }`}
                    onPress={() => {
                      select(event.id);
                      setRound(undefined);
                    }}
                    testID={`tournament-open-${event.id}`}
                    secondary
                  />
                ))}
              </View>
            )}
            <View style={ui.panel}>
              <Text accessibilityRole="header" style={ui.title}>
                New event
              </Text>
              {tournamentFormats.map(format => (
                <Action
                  key={format.id}
                  label={
                    format.id === 'gauntlet'
                      ? 'Gauntlet · 5 opponents'
                      : `${format.title} · ${format.size} entrants`
                  }
                  onPress={() => onCreate(format.id)}
                  testID={`tournament-create-${format.id}`}
                  disabled={busy}
                  secondary
                />
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  page: { padding: 16, gap: 14 },
  pair: { paddingVertical: 10, gap: 6 },
});
