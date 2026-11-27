import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { type ReviewDecision } from '../../career/decisionQuality';
import { type MatchRecord } from '../../career/progression';
import { type Achievement, type HeadToHead } from '../../career/progress';
import { Board } from '../match/Board';
import { boardMetrics } from '../match/boardLayout';
import { usePreferences } from '../preferences/PreferencesProvider';
import { type Palette } from '../preferences/preferences';
import { OpponentAvatar } from '../portraits/OpponentAvatar';
import { Action, Metric, useUi } from './components';

const kinds = ['checker', 'cube'] as const;
const labels = { checker: 'Checker play', cube: 'Cube decisions' };

export function DecisionQuality({
  decisions,
  pending,
}: {
  decisions: ReviewDecision[];
  pending?: boolean;
}) {
  const ui = useUi();
  const references = [...new Set(decisions.map(item => item.reference))];
  const overall = decisions.length
    ? decisions.reduce((sum, item) => sum + item.equityLoss, 0) /
      decisions.length
    : undefined;
  const missed = decisions.filter(
    item =>
      item.kind === 'cube' &&
      item.action === 'No double' &&
      item.alternative === 'Double' &&
      item.equityLoss > 0,
  ).length;
  const cubeErrors = decisions.filter(
    item => item.kind === 'cube' && item.equityLoss > 0,
  ).length;
  return (
    <View style={ui.panel}>
      <Text accessibilityRole="header" style={ui.title}>
        Decision quality
      </Text>
      {kinds.map(kind => {
        const eligible = decisions.filter(item => item.kind === kind);
        const mean =
          eligible.length === 0
            ? undefined
            : eligible.reduce((loss, item) => loss + item.equityLoss, 0) /
              eligible.length;
        return (
          <View key={kind} style={[ui.row, ui.between]}>
            <View style={ui.stretch}>
              <Text style={ui.body}>{labels[kind]}</Text>
              <Text style={ui.tag}>
                {eligible.length}{' '}
                {eligible.length === 1 ? 'decision' : 'decisions'}
              </Text>
            </View>
            <Text style={mean === undefined ? ui.muted : ui.number}>
              {mean === undefined ? 'Unavailable' : mean.toFixed(3)}
            </Text>
          </View>
        );
      })}
      <Text style={ui.muted}>
        {decisions.length === 0
          ? pending
            ? 'Analyzing decisions on this device…'
            : 'No eligible decisions were analyzed.'
          : 'Average equity lost per decision. Lower is better.'}
      </Text>
      {pending && decisions.length > 0 && (
        <Text style={ui.muted}>Analyzing remaining decisions…</Text>
      )}
      {overall !== undefined && references.length === 1 && (
        <Text style={ui.body}>
          Combined average equity loss · {overall.toFixed(3)}
        </Text>
      )}
      {cubeErrors > 0 && (
        <Text style={ui.muted}>
          {cubeErrors} cube decisions to revisit · {missed} missed doubles
        </Text>
      )}
      {references.length > 0 && (
        <Text style={ui.tag}>{references.join(' · ')}</Text>
      )}
    </View>
  );
}

export function QualityTrend({
  recent,
  prior,
}: {
  recent: readonly ReviewDecision[];
  prior: readonly ReviewDecision[];
}) {
  const ui = useUi();
  const rows = kinds.flatMap(kind => {
    const older = prior.filter(item => item.kind === kind);
    const newer = recent.filter(item => item.kind === kind);
    const needed = kind === 'checker' ? 10 : 5;
    if (
      older.length < needed ||
      newer.length < needed ||
      new Set([...older, ...newer].map(item => item.reference)).size !== 1
    )
      return [];
    const average = (values: readonly ReviewDecision[]) =>
      values.reduce((sum, item) => sum + item.equityLoss, 0) / values.length;
    return [
      {
        kind,
        prior: average(older),
        recent: average(newer),
        samples: [older.length, newer.length],
      },
    ];
  });
  if (rows.length === 0) return null;
  return (
    <View style={ui.panel}>
      <Text style={ui.title} accessibilityRole="header">
        Estimated decision-quality trend
      </Text>
      <Text style={ui.muted}>
        Recent compared with prior Career matches. Lower average equity loss is
        better.
      </Text>
      {rows.map(row => (
        <View key={row.kind} style={[ui.row, ui.between]}>
          <View style={ui.stretch}>
            <Text style={ui.body}>{labels[row.kind]}</Text>
            <Text style={ui.tag}>
              {row.samples[0]} prior · {row.samples[1]} recent decisions
            </Text>
          </View>
          <Text style={ui.tag}>
            {row.prior.toFixed(3)} → {row.recent.toFixed(3)}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function MatchReview({
  match,
  decisions,
  pending,
  onBack,
  headToHead,
  achievements = [],
  onRematch,
  onAnother,
  onHome,
  onReplay,
}: {
  match: MatchRecord;
  decisions: ReviewDecision[];
  pending?: boolean;
  onBack: () => void;
  headToHead?: HeadToHead;
  achievements?: Achievement[];
  onRematch?: () => void;
  onAnother?: () => void;
  onHome?: () => void;
  onReplay?: () => void;
}) {
  const ui = useUi();
  const s = useStyles();
  const [boardWidth, setBoardWidth] = useState(0);
  const [lessonIndex, setLessonIndex] = useState(0);
  const lessons = decisions
    .filter(item => item.equityLoss > 0)
    .sort((a, b) => b.equityLoss - a.equityLoss);
  const lesson = lessons[lessonIndex];
  const delta =
    match.ratingBefore !== undefined && match.ratingAfter !== undefined
      ? match.ratingAfter - match.ratingBefore
      : undefined;
  return (
    <View style={ui.stack}>
      <View style={ui.stack}>
        <Action
          label="← Match history"
          onPress={onBack}
          secondary
          testID="close-match-review"
        />
        <View style={ui.panel}>
          <Text accessibilityRole="header" style={ui.heading}>
            Match review
          </Text>
          <View style={ui.row}>
            <OpponentAvatar opponentId={match.opponentId} size={48} />
            <Text style={ui.title}>{match.opponentName}</Text>
          </View>
          <Text style={ui.body}>
            {match.winner === 'player' ? 'Won' : 'Lost'} {match.score.player}–
            {match.score.opponent}
          </Text>
          <Text style={ui.muted}>
            {match.mode === 'career' ? 'Career' : 'Practice'} · {match.games}{' '}
            {match.games === 1 ? 'game' : 'games'}
            {match.resigned ? ' · Resigned' : ''}
            {match.ratingAfter !== undefined
              ? ` · Rating ${match.ratingAfter}${
                  delta === undefined
                    ? ''
                    : ` (${delta >= 0 ? '+' : ''}${delta})`
                }`
              : ''}
          </Text>
          {headToHead && (
            <Text style={ui.muted}>
              {`Career head-to-head today · ${headToHead.wins} ${
                headToHead.wins === 1 ? 'win' : 'wins'
              } · ${headToHead.losses} ${
                headToHead.losses === 1 ? 'loss' : 'losses'
              }`}
            </Text>
          )}
          {achievements.map(item => (
            <Text key={item.id} style={[ui.tag, ui.accent]}>
              Achievement · {item.name}
            </Text>
          ))}
        </View>
      </View>
      {onReplay && (
        <Action
          label="Replay match"
          testID="open-match-replay"
          onPress={onReplay}
          secondary
        />
      )}
      <DecisionQuality decisions={decisions} pending={pending} />
      {lesson && lesson.equityLoss > 0 && (
        <View style={ui.panel}>
          <Text accessibilityRole="header" style={ui.title}>
            Review mistakes
          </Text>
          <Text style={ui.muted}>
            {labels[lesson.kind]} · Game {lesson.gameNumber} · Turn{' '}
            {lesson.turn + 1}
          </Text>
          <Text style={ui.tag}>Your decision</Text>
          <Text style={ui.body}>{lesson.action}</Text>
          <Text style={ui.tag}>Engine preference</Text>
          <Text style={[ui.body, ui.accent]}>{lesson.alternative}</Text>
          <Text style={ui.muted}>
            Equity loss {lesson.equityLoss.toFixed(3)} · Cube{' '}
            {lesson.position.cubeValue}
            {lesson.position.dice
              ? ` · Dice ${lesson.position.dice.join('–')}`
              : ''}
          </Text>
          {lessons.length > 1 && (
            <View style={ui.row}>
              <Action
                label="Previous"
                secondary
                disabled={lessonIndex === 0}
                onPress={() => setLessonIndex(lessonIndex - 1)}
              />
              <Text style={ui.tag}>
                {lessonIndex + 1} of {lessons.length}
              </Text>
              <Action
                label="Next mistake"
                secondary
                disabled={lessonIndex >= lessons.length - 1}
                onPress={() => setLessonIndex(lessonIndex + 1)}
              />
            </View>
          )}
          <View
            style={s.boardSpace}
            onLayout={({ nativeEvent }) =>
              setBoardWidth(nativeEvent.layout.width)
            }
          >
            {boardWidth > 0 && (
              <Board
                board={lesson.position.board}
                metrics={boardMetrics(boardWidth, boardWidth)}
                interactive={false}
                opponentName={match.opponentName}
                moves={[]}
                selected={null}
                onPoint={() => {}}
              />
            )}
          </View>
        </View>
      )}
      {(onRematch || onAnother || onHome) && (
        <View style={ui.stack}>
          {onRematch && (
            <Action
              label="Rematch"
              onPress={onRematch}
              testID="review-rematch"
            />
          )}
          {onAnother && (
            <Action
              label="Challenge another opponent"
              onPress={onAnother}
              secondary
            />
          )}
          {onHome && (
            <Action label="Return to Career" onPress={onHome} secondary />
          )}
        </View>
      )}
    </View>
  );
}

type Trend = { x: number; y: number; rating: number };
const chartHeight = 116;

export function RatingTrend({ values }: { values: number[] }) {
  const ui = useUi();
  const s = useStyles();
  const [width, setWidth] = useState(0);
  const latest = values.slice(-18);
  const min = Math.min(...latest);
  const range = Math.max(12, Math.max(...latest) - min);
  const points: Trend[] = latest.map((rating, index) => ({
    x:
      latest.length === 1
        ? width / 2
        : 5 + ((width - 10) * index) / (latest.length - 1),
    y: chartHeight - 12 - ((rating - min) / range) * (chartHeight - 24),
    rating,
  }));

  return (
    <View
      accessible
      accessibilityLabel={
        latest.length === 0
          ? 'Career rating trend. Complete a rated match to see your trend.'
          : `Career rating trend over ${latest.length} recent matches. First ${
              latest[0]
            }, latest ${latest.at(-1)}.`
      }
      style={s.trend}
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
    >
      {latest.length === 0 ? (
        <Text style={ui.muted}>Complete a rated match to see your trend.</Text>
      ) : (
        <>
          <View pointerEvents="none" style={s.grid} />
          {width > 10 &&
            points.slice(1).map((next, index) => {
              const prior = points[index];
              const dx = next.x - prior.x;
              const dy = next.y - prior.y;
              const line = Math.hypot(dx, dy);
              return (
                <View
                  key={index}
                  pointerEvents="none"
                  style={[
                    s.line,
                    {
                      width: line,
                      left: (prior.x + next.x - line) / 2,
                      top: (prior.y + next.y) / 2,
                      transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
                    },
                  ]}
                />
              );
            })}
          {width > 10 &&
            points.map((point, index) => (
              <View
                key={index}
                pointerEvents="none"
                style={[s.dot, { left: point.x - 4, top: point.y - 3 }]}
              />
            ))}
        </>
      )}
    </View>
  );
}

export function RatingSummary({
  rating,
  peak,
  values,
}: {
  rating: number;
  peak: number;
  values: number[];
}) {
  const ui = useUi();
  return (
    <View style={ui.panel}>
      <Text accessibilityRole="header" style={ui.title}>
        In-app career rating
      </Text>
      <RatingTrend values={values} />
      <View style={ui.row}>
        <Metric label="Current" value={rating} />
        <Metric label="Peak" value={peak} />
      </View>
    </View>
  );
}

function useStyles() {
  const { app } = usePreferences();
  return useMemo(() => createStyles(app), [app]);
}
const createStyles = (matchroom: Palette) =>
  StyleSheet.create({
    boardSpace: { alignItems: 'center' },
    trend: { height: chartHeight, justifyContent: 'center' },
    grid: {
      position: 'absolute',
      top: 8,
      bottom: 8,
      left: 0,
      right: 0,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: matchroom.line,
    },
    line: {
      position: 'absolute',
      height: 2,
      backgroundColor: matchroom.accent,
    },
    dot: {
      position: 'absolute',
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: matchroom.accent,
    },
  });
