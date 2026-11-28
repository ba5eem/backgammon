import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  type gameBreakdown,
  careerRanks,
  localRank,
  type careerProgress,
  type HeadToHead,
} from '../../career/progress';
import {
  getRosterOpponent,
  roster,
  type RosterOpponent,
} from '../../opponents/roster';
import { usePreferences } from '../preferences/PreferencesProvider';
import { type Palette } from '../preferences/preferences';
import { OpponentAvatar } from '../portraits/OpponentAvatar';
import { Action, Metric, useUi } from './components';

export type CareerProgressData = ReturnType<typeof careerProgress>;

export function RankBadge({ rating }: { rating: number }) {
  const ui = useUi();
  const s = useStyles();
  const rank = localRank(rating);
  return (
    <View style={[ui.row, s.rankBadge]}>
      <View style={s.badge} accessibilityElementsHidden>
        <Text style={ui.accent}>{rank.mark}</Text>
      </View>
      <Text
        accessibilityLabel={`${rank.name}, Backgammon rank`}
        style={ui.body}
      >
        {rank.name}
      </Text>
    </View>
  );
}

export function RankLadder({ rating }: { rating: number }) {
  const ui = useUi();
  const [expanded, setExpanded] = useState(false);
  const rank = localRank(rating);
  return (
    <View style={ui.panel}>
      <Text accessibilityRole="header" style={ui.title}>
        Backgammon skill ladder
      </Text>
      <RankBadge rating={rating} />
      <Action
        label={expanded ? 'Hide rating bands' : 'View rating bands'}
        onPress={() => setExpanded(!expanded)}
        testID="toggle-rating-bands"
        secondary
      />
      {expanded && (
        <>
          <Text style={ui.muted}>
            Local ranks use three calibrated opponent reference ratings and the
            scores halfway between them.
          </Text>
          {careerRanks.map((band, index) => {
            const next = careerRanks[index + 1];
            const range = !Number.isFinite(band.minimum)
              ? `Below ${next.minimum}`
              : next
              ? `${band.minimum}–${next.minimum - 1}`
              : `${band.minimum}+`;
            return (
              <View key={band.name} style={[ui.row, ui.between]}>
                <Text style={band === rank ? [ui.body, ui.accent] : ui.body}>
                  {band.name}
                  {band === rank ? ' · Your rank' : ''}
                </Text>
                <Text style={ui.tag}>{range}</Text>
              </View>
            );
          })}
        </>
      )}
    </View>
  );
}

export function CollectionProgress({ data }: { data: CareerProgressData }) {
  const ui = useUi();
  const s = useStyles();
  return (
    <View style={ui.panel}>
      <Text accessibilityRole="header" style={ui.title}>
        Opponent collection
      </Text>
      <View style={ui.row}>
        <Metric
          label="Career opponents played"
          value={`${data.encountered}/${roster.length}`}
        />
        <Metric label="Defeated" value={`${data.defeated}/${roster.length}`} />
        <Metric
          label="Complete"
          value={`${Math.round((100 * data.defeated) / roster.length)}%`}
        />
      </View>
      {data.collection.map(({ name, played, defeated, total }) => (
        <View key={name} style={ui.stack}>
          <View style={[ui.row, ui.between]}>
            <Text style={ui.body}>{name}</Text>
            <Text style={ui.tag}>
              {played} played · {defeated}/{total} defeated
            </Text>
          </View>
          <View style={s.track} accessibilityElementsHidden>
            <View
              style={[
                s.bar,
                { width: `${total ? (100 * defeated) / total : 0}%` },
              ]}
            />
          </View>
        </View>
      ))}
      <Text style={ui.muted}>
        Every opponent is available from the start. Career wins count toward
        your collection.
      </Text>
    </View>
  );
}

export function CareerMilestones({ data }: { data: CareerProgressData }) {
  const ui = useUi();
  const s = useStyles();
  const first = data.rated[0]?.endedAt;
  return (
    <View style={ui.stack}>
      <View style={ui.panel}>
        <Text accessibilityRole="header" style={ui.title}>
          Career milestones
        </Text>
        <View style={ui.row}>
          <Metric label="Peak rating" value={data.peak} />
          <Metric
            label="Longest winning streak"
            value={data.longestWinStreak}
          />
        </View>
        <View style={ui.row}>
          <Metric label="Rated matches" value={data.matches} />
          <Metric
            label="First rated match"
            value={first ? new Date(first).toLocaleDateString() : '—'}
          />
        </View>
        {data.strongestWin && (
          <Text style={ui.muted}>
            Strongest win · {data.strongestWin.opponentName}
          </Text>
        )}
        {data.tournamentCount > 0 && (
          <Text style={ui.muted}>
            Tournaments · {data.tournamentCount} entered · {data.tournamentWins}{' '}
            trophies
          </Text>
        )}
      </View>
      <View style={ui.panel}>
        <Text accessibilityRole="header" style={ui.title}>
          Achievements
        </Text>
        {data.achievements.length > 0 ? (
          [...data.achievements].reverse().map(achievement => (
            <View key={achievement.id} style={ui.row}>
              <View style={s.badge} accessibilityElementsHidden>
                <Text style={ui.accent}>✓</Text>
              </View>
              <View style={ui.stretch}>
                <Text style={ui.body}>{achievement.name}</Text>
                <Text style={ui.tag}>
                  {achievement.unlockedAt
                    ? new Date(achievement.unlockedAt).toLocaleDateString()
                    : 'Earlier match'}
                </Text>
              </View>
            </View>
          ))
        ) : (
          <Text style={ui.muted}>
            Your first Career victory earns your first achievement.
          </Text>
        )}
        <Text style={ui.tag}>
          Collection progress · {data.defeated}/50 for The Collector ·{' '}
          {data.defeated}/{roster.length} for Conqueror
        </Text>
        <Text style={ui.tag}>
          Winning streak · {data.winStreak}/10 for Unstoppable
        </Text>
      </View>
    </View>
  );
}

export function GameResults({
  label,
  data,
}: {
  label: string;
  data: ReturnType<typeof gameBreakdown>;
}) {
  const ui = useUi();
  if (
    !data.documented &&
    !data.resigned &&
    !data.manualMatches &&
    !data.foregroundMs
  )
    return null;
  const seconds = Math.floor(data.foregroundMs / 1000);
  return (
    <View style={ui.panel}>
      <Text accessibilityRole="header" style={ui.title}>
        {label}
      </Text>
      {data.documented > 0 && (
        <>
          <Text style={ui.muted}>
            Based on {data.documented} recorded game results.
          </Text>
          <View style={ui.row}>
            <Metric label="Games won" value={data.won} />
            <Metric label="Games lost" value={data.lost} />
            <Metric label="Auto-finished" value={data.autoFinished} />
          </View>
          <View style={ui.row}>
            <Metric label="Gammons won" value={data.gammons} />
            <Metric label="Backgammons won" value={data.backgammons} />
          </View>
        </>
      )}
      <View style={ui.row}>
        <Metric label="Resigned matches" value={data.resigned} />
        {data.manualMatches > 0 && (
          <Metric label="Manual dice matches" value={data.manualMatches} />
        )}
      </View>
      {seconds > 0 && (
        <Text style={ui.muted}>{`Foreground play recorded · ${Math.floor(
          seconds / 60,
        )} min ${seconds % 60} sec`}</Text>
      )}
    </View>
  );
}

export function Rivals({
  records,
  onRematch,
}: {
  records: HeadToHead[];
  onRematch: (opponent: RosterOpponent) => void;
}) {
  const ui = useUi();
  const s = useStyles();
  return (
    <View style={ui.panel}>
      <Text accessibilityRole="header" style={ui.title}>
        Rivalries
      </Text>
      {records.length === 0 && (
        <Text style={ui.muted}>
          Play an opponent three times in Career to start tracking the rivalry.
        </Text>
      )}
      {records.map(record => {
        const opponent = getRosterOpponent(record.latest.opponentId);
        return (
          <View key={record.latest.opponentId} style={s.rival}>
            <View style={ui.row}>
              <OpponentAvatar opponentId={record.latest.opponentId} size={36} />
              <Text style={ui.body}>
                {record.latest.opponentName}
                {record.nemesis ? ' · Nemesis' : ''}
              </Text>
            </View>
            <Text style={ui.tag}>
              {record.wins} wins · {record.losses} losses ·{' '}
              {Math.abs(record.streak)}{' '}
              {record.streak > 0 ? 'winning' : 'losing'} streak
            </Text>
            {opponent && (
              <Action
                label={`Rematch ${opponent.name}`}
                onPress={() => onRematch(opponent)}
                testID={`rival-rematch-${opponent.id}`}
                secondary
              />
            )}
          </View>
        );
      })}
      {records.length > 0 && (
        <Text style={ui.muted}>
          A nemesis has won at least 75% of four or more Career encounters.
        </Text>
      )}
    </View>
  );
}

function useStyles() {
  const { app } = usePreferences();
  return useMemo(() => createStyles(app), [app]);
}
const createStyles = (matchroom: Palette) =>
  StyleSheet.create({
    rankBadge: { flexShrink: 1 },
    badge: {
      width: 30,
      height: 30,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: matchroom.accent,
      borderRadius: 11,
      backgroundColor: matchroom.highlight,
    },
    track: {
      height: 5,
      borderRadius: 3,
      backgroundColor: matchroom.rail,
      overflow: 'hidden',
    },
    bar: { height: 5, backgroundColor: matchroom.accent },
    rival: {
      paddingVertical: 8,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: matchroom.line,
      gap: 5,
    },
  });
