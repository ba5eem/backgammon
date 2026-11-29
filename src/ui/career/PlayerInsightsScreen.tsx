import React, { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import {
  insightMistakeThreshold,
  insightsMatchLimit,
  playerInsights,
  type PlayerInsights,
} from '../../career/playerInsights';
import type { CareerMode } from '../../career/progression';
import { trainingLessons, type Lesson } from '../../game/trainingLessons';
import type { CareerSnapshot } from '../../storage/careerStorage';
import { JournalPage, journalLayout } from '../journal/journalLayout';
import { RatingTrend } from './MatchInsights';
import { Action, Metric, useUi } from './components';
import { usePreferences } from '../preferences/PreferencesProvider';

const modes = ['career', 'practice'] as const;

function Trend({ label, data }: { label: string; data: NonNullable<PlayerInsights['checkerTrend']> }) {
  const ui = useUi();
  const { app } = usePreferences();
  const maximum = Math.max(data.previous.average, data.recent.average, 0.001);
  return <View style={ui.panel}>
    <Text accessibilityRole="header" style={ui.title}>{label}</Text>
    <Text style={ui.muted}>Average equity lost per decision. Lower is better.</Text>
    {([['Previous', data.previous], ['Recent', data.recent]] as const).map(([name, item]) => (
      <View key={name} style={{ gap: 5 }}>
        <Text style={ui.body}>{name} · {item.average.toFixed(3)} · {item.count} decisions</Text>
        <View accessible={false} style={{ backgroundColor: app.line, height: 5, borderRadius: 4 }}>
          <View style={{ width: `${(item.average / maximum) * 100}%`, backgroundColor: app.accent, height: 5, borderRadius: 4 }} />
        </View>
      </View>
    ))}
  </View>;
}

export function PlayerInsightsScreen({ snapshot, onBack, onReview, onPractice }: {
  snapshot: Pick<CareerSnapshot, 'history' | 'reviews' | 'jobs' | 'journals'>;
  onBack: () => void;
  onReview: (id: string) => void;
  onPractice: (id: Lesson['id']) => void;
}) {
  const [mode, setMode] = useState<CareerMode>('career');
  const ui = useUi();
  const data = useMemo(() => playerInsights({
    ...snapshot, mode, pendingMatchIds: snapshot.jobs.map(job => job.matchId),
  }), [snapshot, mode]);
  const nextLesson = trainingLessons.find(lesson => lesson.id === data.focus?.lessonId) ?? trainingLessons[0];
  const { focus, strength } = data;

  return <JournalPage title="Insights" onBack={onBack}>
    <ScrollView contentContainerStyle={journalLayout.content}>
      <View style={ui.row} accessibilityRole="tablist">
        {modes.map(item => <Action key={item} label={item === 'career' ? 'Career insights' : 'Practice insights'}
          selected={mode === item} onPress={() => setMode(item)} style={ui.stretch} />)}
      </View>
      {data.rating.length > 1 && <View style={ui.panel}>
        <Text accessibilityRole="header" style={ui.title}>Career rating · {data.rating.at(-1)}</Text>
        <RatingTrend values={data.rating} />
      </View>}
      <View style={ui.panel}>
        <Text accessibilityRole="header" style={ui.title}>Decision quality</Text>
        <Text style={ui.muted}>
          {data.reviewedMatches} of {data.matches} eligible matches reviewed · up to {insightsMatchLimit} recent matches
        </Text>
        {data.pendingMatches > 0 && <Text accessibilityLiveRegion="polite" style={ui.muted}>Analyzing {data.pendingMatches} completed {data.pendingMatches === 1 ? 'match' : 'matches'}…</Text>}
        <Text style={ui.muted}>Equity loss is the advantage the engine estimates a decision gave up.</Text>
        <View style={ui.row}>
          <Metric label="Checker loss per move" value={data.checker?.average.toFixed(3) ?? '—'} />
          <Metric label="Cube loss per decision" value={data.cube?.average.toFixed(3) ?? '—'} />
        </View>
        <Text style={ui.muted}>{data.reference ? `${data.reference} · ${data.checker?.count ?? 0} checker and ${data.cube?.count ?? 0} cube decisions` : 'Finish a match to start building your analysis.'}</Text>
      </View>
      {data.checkerTrend && <Trend label="Checker-play trend" data={data.checkerTrend} />}
      {data.cubeTrend && <Trend label="Doubling-cube trend" data={data.cubeTrend} />}
      <View style={ui.panel}>
        <Text accessibilityRole="header" style={ui.title}>Strengths and recurring mistakes</Text>
        {strength && <Text style={ui.body}>Strength · {strength.label} averaged {strength.average.toFixed(3)} lost across {strength.count} decisions.</Text>}
        {focus
          ? <Text style={ui.body}>Focus · {focus.label} had {focus.mistakes} mistakes across {focus.mistakeMatches} matches.</Text>
          : <Text style={ui.muted}>Patterns need comparable decisions from more than one match.</Text>}
        {data.skill.map(item => <Text key={item.id} style={ui.muted}>{item.label} · {item.mistakes} of {item.count} mistakes · average loss {item.average.toFixed(3)}</Text>)}
        {!!data.skill.length && <Text style={ui.tag}>A mistake here means at least {insightMistakeThreshold.toFixed(2)} estimated equity lost.</Text>}
      </View>
      <View style={ui.panel}>
        <Text accessibilityRole="header" style={ui.title}>Playing tendencies</Text>
        {data.tendencies.length ? <>
          {data.styleLead && <Text style={ui.body}>Recent lean · {data.styleLead.style}</Text>}
          <Text style={ui.muted}>Recent reviewed contact decisions where you had a choice.</Text>
          {data.tendencies.map(item => <Text key={item.id} style={ui.body}>{item.label} · {item.choices} of {item.opportunities}</Text>)}
        </> : <Text style={ui.muted}>Play more contact positions to see which options you tend to choose.</Text>}
      </View>
      <View style={ui.panel}>
        <Text accessibilityRole="header" style={ui.title}>Practice next</Text>
        <Text style={ui.body}>{focus?.tip ?? 'Start with an opening drill while your match sample builds.'}</Text>
        <Action label={nextLesson.title} onPress={() => onPractice(nextLesson.id)} />
        {focus?.example && <View style={{ gap: 8 }}>
          <Text style={ui.muted}>Example · Game {focus.example.decision.gameNumber}, turn {focus.example.decision.turn + 1}. You chose {focus.example.decision.action}. The engine preferred {focus.example.decision.alternative}.</Text>
          <Action label="Review example match" onPress={() => onReview(focus.example!.matchId)} secondary />
        </View>}
      </View>
      <Text style={ui.muted}>Career and Practice are measured separately. Matches with manual dice or automated play are excluded. Decisions awaiting review enter the sample once analysis finishes.</Text>
    </ScrollView>
  </JournalPage>;
}
