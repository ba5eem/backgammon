import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import {
  diceStatistics,
  fairDieFrequency,
  fairDoublesFrequency,
  matchRolls,
  type MatchJournal,
} from '../../game/matchJournal';
import { usePreferences } from '../preferences/PreferencesProvider';
import {
  JournalButton,
  journalLayout as layout,
  JournalPage,
} from './journalLayout';

const roles = [
  ['all', 'All rolls'],
  ['player', 'Your dice'],
  ['opponent', 'AI dice'],
] as const;

function percent(value: number): string {
  return `${(100 * value).toFixed(1)}%`;
}

export function DiceStatisticsScreen({
  journals,
  matchId,
  onBack,
}: {
  journals: Record<string, MatchJournal>;
  matchId?: string;
  onBack: () => void;
}) {
  const { app } = usePreferences();
  const [role, setRole] = useState<(typeof roles)[number][0]>('all');
  const [thisMatch, setThisMatch] = useState(Boolean(matchId));
  const focus = useMemo(
    () =>
      matchId
        ? journals[matchId]
        : Object.values(journals).reduce<MatchJournal | undefined>(
            (latest, candidate) => {
              const candidateTime = candidate.entries.at(-1)?.at ?? -1;
              const latestTime = latest?.entries.at(-1)?.at ?? -1;
              return candidateTime > latestTime ? candidate : latest;
            },
            undefined,
          ),
    [journals, matchId],
  );
  const summary = useMemo(
    () =>
      diceStatistics(thisMatch && focus ? [focus] : Object.values(journals)),
    [focus, journals, thisMatch],
  )[role];
  const rolls = useMemo(() => (focus ? matchRolls(focus) : []), [focus]);
  const panel = [
    layout.panel,
    { backgroundColor: app.panel, borderColor: app.line },
  ];
  const heading = [layout.title, { color: app.text }];
  const detail = [layout.detail, { color: app.muted }];
  const header = (
    <View style={styles.summary}>
      {focus && (
        <View style={layout.row}>
          <JournalButton
            label="Recorded history"
            active={!thisMatch}
            onPress={() => setThisMatch(false)}
          />
          <JournalButton
            label={matchId ? 'This match' : 'Most recent match'}
            active={thisMatch}
            onPress={() => setThisMatch(true)}
          />
        </View>
      )}
      <View style={layout.row}>
        {roles.map(([value, label]) => (
          <JournalButton
            key={value}
            label={label}
            active={role === value}
            onPress={() => setRole(value)}
          />
        ))}
      </View>
      <View style={panel}>
        <Text accessibilityRole="header" style={heading}>
          Recorded RNG dice
        </Text>
        <Text testID="dice-sample-size" style={detail}>
          {summary.rolls} {summary.rolls === 1 ? 'roll' : 'rolls'} observed ·{' '}
          {summary.dice} individual {summary.dice === 1 ? 'die' : 'dice'}
        </Text>
        <Text style={detail}>
          Average {summary.average === null ? '—' : summary.average.toFixed(2)}{' '}
          · fair-die expectation 3.50
        </Text>
        <Text style={detail}>
          Doubles {summary.doubles}/{summary.regularRolls}
          {summary.doublesFrequency === null
            ? ''
            : ` (${percent(summary.doublesFrequency)})`}
          {' · expected '}
          {percent(fairDoublesFrequency)}
        </Text>
        {summary.distribution.map((count, index) => {
          const die = index + 1;
          const frequency = summary.dice ? count / summary.dice : 0;
          return (
            <View
              key={die}
              accessible
              accessibilityLabel={`Die ${die}: ${count}, ${percent(frequency)}`}
              style={styles.distribution}
            >
              <Text style={[styles.dieFace, { color: app.text }]}>{die}</Text>
              <View style={[styles.track, { backgroundColor: app.rail }]}>
                <View
                  style={[
                    styles.fill,
                    {
                      backgroundColor: app.accent,
                      width: `${frequency * 100}%`,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.expected,
                    {
                      backgroundColor: app.text,
                      left: `${fairDieFrequency * 100}%`,
                    },
                  ]}
                />
              </View>
              <Text style={[detail, layout.count]}>{count}</Text>
            </View>
          );
        })}
        <Text style={detail}>
          Each face is expected about {percent(fairDieFrequency)} of the time.
          Short samples often vary.
        </Text>
        <Text style={detail}>
          Opening dice count toward face distribution. Doubles use regular turns
          only. Manual dice games are excluded.
        </Text>
      </View>
      <View style={panel}>
        <Text accessibilityRole="header" style={heading}>
          {matchId ? 'Match rolls' : 'Most recent match rolls'}
        </Text>
        <Text style={detail}>
          {focus
            ? `You vs ${focus.opponent.name} · ${rolls.length} recorded rolls${
                focus.complete ? '' : ' · partial history'
              }`
            : 'Rolls will appear here after you play.'}
        </Text>
      </View>
    </View>
  );
  return (
    <JournalPage title="Dice statistics" onBack={onBack}>
      <FlatList
        contentContainerStyle={layout.content}
        data={rolls}
        keyExtractor={(item, index) =>
          `${item.gameNumber}-${item.turn}-${index}`
        }
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <View style={panel}>
            <Text testID="recorded-roll" style={heading}>
              {item.side === 'opening'
                ? 'Opening'
                : item.side === 'player'
                ? 'You'
                : focus?.opponent.name ?? 'Opponent'}
              {' · '}
              {item.dice.join('–')}
            </Text>
            <Text style={detail}>
              Game {item.gameNumber}
              {item.side === 'opening' ? '' : ` · Turn ${item.turn + 1}`}
              {item.source === 'manual' ? ' · Physical dice' : ''}
              {item.automation === 'assisted'
                ? ' · Assisted play'
                : item.automation === 'guaranteed'
                ? ' · Guaranteed finish'
                : ''}
            </Text>
          </View>
        )}
      />
    </JournalPage>
  );
}

const styles = StyleSheet.create({
  summary: { gap: 12 },
  distribution: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dieFace: { width: 16, fontSize: 16, fontWeight: '700' },
  track: { flex: 1, borderRadius: 4, height: 8 },
  fill: { height: 8, borderRadius: 4 },
  expected: { position: 'absolute', width: 1, top: 0, bottom: 0 },
});
