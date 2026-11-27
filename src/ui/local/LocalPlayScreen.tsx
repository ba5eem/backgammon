import React, { useMemo, useState, useRef } from 'react';
import {
  Pressable,
  ScrollView,
  Settings,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  createMatch,
  matchLengths,
  matchWinner,
  type MatchLength,
  type MatchState,
} from '../../game/match';
import { validMatch } from '../../storage/activeMatch';
import { MatchScreen } from '../match/MatchScreen';
import { usePreferences } from '../preferences/PreferencesProvider';

type Players = { player: string; opponent: string };
type LocalResult = {
  id: string;
  names: Players;
  points: string;
  winner: string;
};
type LocalSnapshot = {
  active: { match: MatchState; names: Players; rotate?: boolean } | null;
  history: LocalResult[];
};
const storeKey = 'matchroom.local-play.v1';
const empty: LocalSnapshot = { active: null, history: [] };

function readLocal(): LocalSnapshot {
  const raw = Settings.get(storeKey);
  if (typeof raw !== 'string') return empty;
  const value = JSON.parse(raw);
  if (
    !value ||
    !Array.isArray(value.history) ||
    (value.active !== null &&
      (!validMatch(value.active?.match) ||
        typeof value.active.names?.player !== 'string' ||
        typeof value.active.names?.opponent !== 'string'))
  ) {
    throw new Error('Local multiplayer save is invalid');
  }
  return value;
}

export function LocalPlayScreen({ onBack }: { onBack(): void }) {
  const { app } = usePreferences();
  const [stored, setStored] = useState<LocalSnapshot | undefined>(() => {
    try {
      return readLocal();
    } catch {
      return undefined;
    }
  });
  const latest = useRef(stored);
  const [playing, setPlaying] = useState(false);
  const [names, setNames] = useState<Players>({
    player: 'Player 1',
    opponent: 'Player 2',
  });
  const [rotate, setRotate] = useState(false);
  const [length, setLength] = useState<MatchLength>(5);
  const text = { color: app.text };

  const storage = useMemo(
    () => ({
      async load() {
        return latest.current?.active?.match ?? null;
      },
      async save(match: MatchState) {
        const current = latest.current;
        if (!current?.active || current.active.match.id !== match.id)
          throw new Error('Local match changed.');
        const winner = matchWinner(match);
        const history =
          winner && !current.history.some(row => row.id === match.id)
            ? [
                ...current.history,
                {
                  id: match.id,
                  names: current.active.names,
                  points: `${match.score.player}–${match.score.opponent}`,
                  winner: current.active.names[winner],
                },
              ]
            : current.history;
        write({ active: { ...current.active, match }, history });
      },
    }),
    [],
  );

  function write(value: LocalSnapshot) {
    Settings.set({ [storeKey]: JSON.stringify(value) });
    latest.current = value;
    setStored(value);
  }

  function start() {
    if (!stored || (stored.active && !matchWinner(stored.active.match))) return;
    const players = {
      player: names.player.trim() || 'Player 1',
      opponent: names.opponent.trim() || 'Player 2',
    };
    write({
      ...stored,
      active: {
        match: createMatch(`local-${Date.now()}`, length),
        names: players,
        rotate,
      },
    });
    setPlaying(true);
  }

  function button(label: string, onPress: () => void, selected?: boolean) {
    return (
      <Pressable
        key={label}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        style={[
          s.button,
          {
            borderColor: app.line,
            backgroundColor: selected ? app.highlight : app.panel,
          },
        ]}
        onPress={onPress}
      >
        <Text style={text}>{label}</Text>
      </Pressable>
    );
  }

  if (playing && stored?.active) {
    return (
      <MatchScreen
        storage={storage}
        localNames={stored.active.names}
        rotateLocal={stored.active.rotate}
        onReview={() => setPlaying(false)}
        onExit={() => setPlaying(false)}
      />
    );
  }

  const resumable = stored?.active && !matchWinner(stored.active.match);
  return (
    <SafeAreaView style={[s.safe, { backgroundColor: app.background }]}>
      <ScrollView contentContainerStyle={s.content}>
        {button('Back', onBack)}
        <Text style={[s.title, text]} accessibilityRole="header">
          Local multiplayer
        </Text>
        <Text style={text}>
          Two players share this iPhone. These results stay separate from Career
          and Practice.
        </Text>
        {stored === undefined && (
          <Text accessibilityRole="alert" style={text}>
            Could not open local multiplayer data. The save has been kept.
          </Text>
        )}
        {resumable && button('Continue local match', () => setPlaying(true))}
        {stored && !resumable && (
          <>
            {(['player', 'opponent'] as const).map((side, index) => (
              <TextInput
                key={side}
                accessibilityLabel={`Player ${index + 1} name`}
                value={names[side]}
                onChangeText={name => setNames({ ...names, [side]: name })}
                maxLength={28}
                style={[s.input, text, { borderColor: app.line }]}
              />
            ))}
            <View style={s.row}>
              {matchLengths.map(points =>
                button(
                  `To ${points}`,
                  () => setLength(points),
                  length === points,
                ),
              )}
            </View>
            {button(
              'Rotate board for the second player',
              () => setRotate(!rotate),
              rotate,
            )}
            {button('Start local match', start)}
          </>
        )}
        <Text style={[s.heading, text]} accessibilityRole="header">
          Local results
        </Text>
        {!stored?.history.length && (
          <Text style={text}>Completed matches will appear here.</Text>
        )}
        {stored?.history
          .slice()
          .reverse()
          .map(row => (
            <Text key={row.id} style={text}>
              {`${row.names.player} vs. ${row.names.opponent} · ${row.points} · ${row.winner} won`}
            </Text>
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 16, gap: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  title: { fontSize: 27, fontWeight: '800' },
  heading: { fontSize: 18, fontWeight: '700' },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  button: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
});
