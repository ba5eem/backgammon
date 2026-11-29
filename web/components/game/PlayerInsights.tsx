'use client';

import { useMemo, useState } from 'react';
import {
  insightMistakeThreshold,
  insightsMatchLimit,
  playerInsights,
  type PlayerInsights as InsightData,
} from '@core/career/playerInsights';
import type { CareerMode } from '@core/career/progression';
import { analyzePreparedDecision } from '@core/career/decisionQuality';
import { trainingLessons } from '@core/game/trainingLessons';
import { Board } from './Board';
import type { usePlayRoom } from './usePlayRoom';
import styles from './play.module.css';

type Room = ReturnType<typeof usePlayRoom>;

function Trend({ title, trend }: { title: string; trend: NonNullable<InsightData['checkerTrend']> }) {
  const max = Math.max(trend.previous.average, trend.recent.average, 0.001);
  return <section className={styles.insightCard}>
    <h3>{title}</h3>
    <p className={styles.note}>Average equity lost. Lower is better.</p>
    {([['Previous', trend.previous], ['Recent', trend.recent]] as const).map(([label, item]) => (
      <div key={label} className={styles.insightTrend}>
        <span>{label} · {item.average.toFixed(3)} · {item.count} decisions</span>
        <meter min={0} max={max} value={item.average} aria-hidden="true" />
      </div>
    ))}
  </section>;
}

function InsightCards({ room }: { room: Room }) {
  const [mode, setMode] = useState<CareerMode>('career');
  const [reviewing, setReviewing] = useState(false);
  const [failure, setFailure] = useState(false);
  const snapshot = room.snapshot;
  const data = useMemo(() => playerInsights({
    mode,
    history: snapshot?.history ?? [],
    journals: snapshot?.journals,
    reviews: snapshot?.reviews ?? {},
    pendingMatchIds: snapshot?.jobs.map(job => job.matchId),
  }), [mode, snapshot]);
  const queued = snapshot?.jobs ?? [];
  const nextMatch = [...data.recentMatchIds].reverse().find(id => queued.some(job => job.matchId === id));
  const { strength, focus } = data;
  const example = focus?.example?.decision;
  const lesson = trainingLessons.find(item => item.id === focus?.lessonId) ?? trainingLessons[0];

  async function run() {
    if (!room.storage || !nextMatch || reviewing) return;
    setReviewing(true);
    setFailure(false);
    try {
      for (const job of queued.filter(item => item.matchId === nextMatch)) {
        const decision = await analyzePreparedDecision(job.decision, { retryEngineErrors: true });
        await room.storage.completeReview(job, decision);
      }
    } catch {
      setFailure(true);
    } finally {
      setReviewing(false);
    }
  }

  return <>
    <div className={styles.actions} role="group" aria-label="Insights mode">
      {(['career', 'practice'] as const).map(item => <button key={item} type="button"
        className={mode === item ? styles.primary : styles.secondary} aria-pressed={mode === item}
        disabled={reviewing} onClick={() => setMode(item)}>{item === 'career' ? 'Career' : 'Practice'}</button>)}
    </div>
    {data.rating.length > 1 && <section className={styles.insightCard}>
      <h3>Career rating · {data.rating.at(-1)}</h3>
      <p className={styles.note}>From {data.rating[0]} over {data.rating.length - 1} rated matches.</p>
    </section>}
    <div className={styles.insightGrid}>
      <section className={styles.insightCard}>
        <h3>Decision quality</h3>
        <p className={styles.note}>{data.reviewedMatches} of {data.matches} eligible matches reviewed · up to {insightsMatchLimit} recent matches</p>
        <p className={styles.note}>Equity loss is the advantage the engine estimates a decision gave up.</p>
        {data.reference ? <>
          <dl className={styles.insightMetrics}>
            <div><dt>Checker loss per move</dt><dd>{data.checker?.average.toFixed(3) ?? '—'}</dd></div>
            <div><dt>Cube loss per decision</dt><dd>{data.cube?.average.toFixed(3) ?? '—'}</dd></div>
          </dl>
          <p className={styles.note}>{data.reference} · {data.checker?.count ?? 0} checker and {data.cube?.count ?? 0} cube decisions</p>
        </> : <p className={styles.note}>Finish a match to start building your analysis.</p>}
        {(data.pendingMatches > 0 || reviewing) && <>
          <p className={styles.note} role="status">{reviewing ? 'Reviewing the match…' : `${data.pendingMatches} completed ${data.pendingMatches === 1 ? 'match awaits' : 'matches await'} analysis.`}</p>
          <button type="button" className={styles.secondary} disabled={reviewing || room.busy || room.opponentThinking || !!room.finish}
            onClick={() => void run()}>Analyze next match</button>
        </>}
        {failure && <p className={styles.note} role="alert">Analysis paused. Your match is saved and you can retry.</p>}
      </section>
      <section className={styles.insightCard}>
        <h3>Strengths and recurring mistakes</h3>
        {strength && <p>Strength · {strength.label} averaged {strength.average.toFixed(3)} lost across {strength.count} decisions.</p>}
        {focus ? <p>Focus · {focus.label} had {focus.mistakes} mistakes across {focus.mistakeMatches} matches.</p>
          : <p className={styles.note}>Patterns need comparable decisions from more than one match.</p>}
        {!!data.skill.length && <>
          <ul>{data.skill.map(item => <li key={item.id}><strong>{item.label}</strong><span>{item.mistakes} of {item.count} mistakes · {item.average.toFixed(3)} average loss</span></li>)}</ul>
          <p className={styles.note}>Mistakes here cost at least {insightMistakeThreshold.toFixed(2)} estimated equity.</p>
        </>}
      </section>
      {data.checkerTrend && <Trend title="Checker-play trend" trend={data.checkerTrend} />}
      {data.cubeTrend && <Trend title="Doubling-cube trend" trend={data.cubeTrend} />}
      <section className={styles.insightCard}>
        <h3>Playing tendencies</h3>
        {data.tendencies.length ? <>
          {data.styleLead && <p>Recent lean · {data.styleLead.style}</p>}
          <p className={styles.note}>Recent reviewed contact decisions where you had a choice.</p>
          <ul>{data.tendencies.map(item => <li key={item.id}><strong>{item.label}</strong><span>{item.choices} of {item.opportunities}</span></li>)}</ul>
        </> : <p className={styles.note}>Play more contact positions to see which options you tend to choose.</p>}
      </section>
      <section className={styles.insightCard}>
        <h3>Practice next</h3>
        <p>{focus?.tip ?? 'Start with an opening exercise while your match sample builds.'}</p>
        <details className={styles.details}>
          <summary>{lesson.title}</summary>
          <p className={styles.note}>{lesson.prompt}</p>
        </details>
        {example && <details className={styles.details}>
          <summary>See an example from your match</summary>
          <p className={styles.note}>Game {example.gameNumber}, turn {example.turn + 1}. You chose {example.action}. The engine preferred {example.alternative}.</p>
          <Board position={example.position.board} theme={room.settings.theme} />
        </details>}
      </section>
    </div>
    <p className={styles.note}>Career and Practice are measured separately. Matches with manual dice or automated play are excluded. Decisions awaiting review enter the sample once analysis finishes.</p>
  </>;
}

export function PlayerInsights({ room, open, onOpen }: { room: Room; open: boolean; onOpen: () => void }) {
  return <section id="player-insights" className={styles.history} aria-labelledby="player-insights-title">
    <h2 id="player-insights-title">Insights</h2>
    {open ? <InsightCards room={room} /> : <>
      <p className={styles.note}>See how your game is changing and what to work on next.</p>
      <div><button type="button" className={styles.secondary} onClick={onOpen}>Open insights</button></div>
    </>}
  </section>;
}
