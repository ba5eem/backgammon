'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { careerStats, openSage, startingRating, type CareerMode } from '@core/career/progression';
import { careerProgress, localRank } from '@core/career/progress';
import { analyzePreparedDecision, type ReviewDecision } from '@core/career/decisionQuality';
import { type Die, diceForTurn, type Roll } from '@core/game/dice';
import { matchLengths, type MatchLength, type MatchState } from '@core/game/match';
import { diceStatistics, replayMatch, type MatchJournal } from '@core/game/matchJournal';
import { startingBoard, type Move } from '@core/game/rules';
import { getRosterOpponent, roster } from '@core/opponents/roster';
import { strengthBand } from '@core/opponents/strengthBands';
import { ArkadiumCredit } from '@/components/ArkadiumCredit';
import { OfflineControls } from '@/components/OfflineControls';
import type { WebSettings } from '@/lib/storage';
import { LocalData } from './LocalData';
import { PlayerInsights } from './PlayerInsights';
import { Board } from './Board';
import { usePlayRoom } from './usePlayRoom';
import styles from './play.module.css';

const defaultOpponent = getRosterOpponent('flint-v1') ?? roster[0];
const initialBoard = startingBoard();
const modeNames = { career: 'Career', practice: 'Practice' } as const;
const pips: Record<Die, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function Dice({ roll, spent }: { roll?: Roll; spent: readonly Move[] }) {
  const dice = roll ? diceForTurn(roll) : [];
  const used = spent.map(step => step.die);
  return (
    <div className={styles.dice} role="group" aria-label="Dice">
      {dice.map((face, position) => {
        const index = used.indexOf(face);
        if (index >= 0) used.splice(index, 1);
        return (
          <span className={styles.die} data-used={index >= 0 || undefined} role="img" key={position}
            aria-label={`Die ${face}, ${index >= 0 ? 'used' : 'available'}`}>
            {pips[face].map(pip =>
              <span key={pip} style={{ gridColumn: pip % 3 + 1, gridRow: Math.floor(pip / 3) + 1 }} />,
            )}
          </span>
        );
      })}
    </div>
  );
}

function RoundScore({ name, score, side }: { name: string; score: number; side: 'player' | 'opponent' }) {
  return (
    <div className={styles.player} data-side={side}>
      <span className={styles.seatToken} aria-hidden="true" />
      <span>{name}</span>
      <strong>{score}</strong>
    </div>
  );
}

type Room = ReturnType<typeof usePlayRoom>;

function statusText(room: Room, rival: string) {
  const { match, winner } = room;
  if (!match) return { title: 'Ready to play', detail: 'Choose an opponent to start.' };
  if (winner) {
    return { title: winner === 'player' ? 'You won the match' : `${rival} won the match`, detail: `Final score ${match.score.player}–${match.score.opponent}` };
  }
  if (match.result) {
    return {
      title: match.result.winner === 'player' ? 'You won the game' : `${rival} won the game`,
      detail: `${match.result.points} ${match.result.points === 1 ? 'point' : 'points'} awarded`,
    };
  }
  if (match.offerBy === 'opponent') return { title: `${rival} offers ${match.cube.value * 2}`, detail: 'Take the cube or pass this game.' };
  if (room.finish) return {
    title: room.finish === 'guaranteed' ? 'Playing out guaranteed result' : 'Assisted finish',
    detail: match.offerBy || room.canDouble ? 'Waiting for your cube decision.' : 'Playing legal turns with the same dice as normal play.',
  };
  if (room.opponentThinking) return { title: `${rival}’s turn`, detail: match.offerBy ? 'Responding to your double…' : room.lastMove ? 'Playing checkers…' : 'Considering the board…' };
  if (room.openingTie) return { title: 'A tied opening roll', detail: `Both rolled ${room.openingTie[0]}. Roll again.` };
  if (match.game.phase === 'opening') return { title: 'Opening roll', detail: 'The higher die plays first using both dice.' };
  if (room.playerMoving) {
    if (room.canConfirm) return { title: 'Your turn', detail: match.game.phase === 'move' && match.game.steps.length ? 'Confirm your moves when you’re ready.' : 'No legal move. Pass to end your turn.' };
    return { title: 'Your turn', detail: room.selected === 'bar' ? 'Reenter from the bar first.' : room.selected !== null ? 'Choose a destination for that checker.' : 'Select one of your checkers.' };
  }
  return { title: 'Your turn', detail: room.fallback ? 'The opponent used a legal fallback move.' : 'Roll to make your move.' };
}

function PhysicalDice({ onRoll, disabled }: { onRoll: (dice: Roll) => void; disabled: boolean }) {
  const [first, setFirst] = useState<Die>(1);
  const [second, setSecond] = useState<Die>(1);
  return (
    <form className={styles.manual} onSubmit={event => { event.preventDefault(); onRoll([first, second]); }}>
      <label>First die<select value={first} onChange={event => setFirst(Number(event.target.value) as Die)}>
        {[1, 2, 3, 4, 5, 6].map(value => <option key={value}>{value}</option>)}
      </select></label>
      <label>Second die<select value={second} onChange={event => setSecond(Number(event.target.value) as Die)}>
        {[1, 2, 3, 4, 5, 6].map(value => <option key={value}>{value}</option>)}
      </select></label>
      <button className={styles.primary} disabled={disabled}>Use roll</button>
    </form>
  );
}

function MatchControls({ room, rival }: { room: Room; rival: string }) {
  const { match, busy } = room;
  const game = match?.game;
  const status = statusText(room, rival);
  const steps = game?.phase === 'move' ? game.steps : [];
  const finishing = Boolean(room.finish && !room.canDouble);
  const rolling = game?.phase === 'move' ? game.dice : room.openingTie;
  return (
    <section className={styles.controls} aria-label="Match controls" aria-busy={busy} data-manual={match?.manualDice || undefined}>
      <div className={styles.turn}>
        <div role="status" aria-live="polite">
          <strong data-testid={room.winner ? 'match-result' : 'turn-status'}>{status.title}</strong>
          <p>{status.detail}</p>
        </div>
        <Dice roll={rolling} spent={room.diceUsed} />
      </div>
      <div className={styles.actions}>
        {match?.offerBy === 'opponent' && <>
          <button className={styles.secondary} type="button" data-testid="pass" onClick={() => void room.action({ type: 'drop', side: 'player' })} disabled={busy}>Pass</button>
          <button className={styles.primary} type="button" data-testid="take" onClick={() => void room.action({ type: 'take', side: 'player' })} disabled={busy}>Take cube</button>
        </>}
        {room.canRoll && match && <>
          {room.canDouble && <button className={styles.secondary} type="button" data-testid="double" aria-label={`Offer to double the cube to ${match.cube.value * 2}`} onClick={() => void room.action({ type: 'offer', side: 'player' })} disabled={busy}>Offer double</button>}
          {match.manualDice
            ? <PhysicalDice onRoll={dice => void room.roll(dice)} disabled={busy} />
            : <button className={styles.primary} type="button" data-testid="roll" onClick={() => void room.roll()} disabled={busy || finishing}>Roll dice</button>}
        </>}
        {room.playerMoving && <>
          <button className={styles.secondary} type="button" data-testid="undo" onClick={() => void room.action({ type: 'game', action: { type: 'undo' } })} disabled={busy || finishing || !steps.length}>Undo</button>
          {steps.length > 1 && <button className={styles.secondary} type="button" onClick={() => void room.action({ type: 'game', action: { type: 'undo-all' } })} disabled={busy || finishing}>Undo all</button>}
          <button className={styles.primary} type="button" data-testid="confirm" onClick={() => void room.action({ type: 'game', action: { type: 'confirm' } })} disabled={busy || finishing || !room.canConfirm}>
            {room.canConfirm && !steps.length ? 'Pass turn' : 'Confirm turn'}
          </button>
        </>}
        {match?.result && !room.winner && <button className={styles.primary} type="button" data-testid="next-game" onClick={() => void room.action({ type: 'next-game' })} disabled={busy}>Next game</button>}
        {room.finish && <button className={styles.secondary} type="button" onClick={room.cancelFinish}>Cancel finish</button>}
      </div>
    </section>
  );
}

function MatchSetup({ room, initialOpponent }: { room: Room; initialOpponent: string }) {
  const [selected, setSelected] = useState(initialOpponent);
  const [points, setPoints] = useState<MatchLength>(5);
  const [strength, setStrength] = useState(() => getRosterOpponent(initialOpponent)?.strength ?? 1);
  const [manual, setManual] = useState(false);
  const ratings = room.snapshot ? careerStats(room.snapshot.history) : undefined;
  const profiled = getRosterOpponent(selected);
  const opponent = profiled ?? (room.mode === 'career' ? defaultOpponent : openSage);
  function pick(id: string) {
    setSelected(id);
    setStrength(getRosterOpponent(id)?.strength ?? 1);
  }

  return (
    <form className={styles.card} onSubmit={event => {
      event.preventDefault();
      void room.start(opponent, points, room.mode === 'career' ? profiled?.strength ?? defaultOpponent.strength : strength, manual);
    }}>
      <div>
        <p className={styles.kicker}>{room.mode === 'career' ? 'Rated play' : 'Unrated play'}</p>
        <h2>Match setup</h2>
      </div>
      <label className={styles.field}>
        Opponent
        <select aria-label="Opponent" value={opponent.id} onChange={event => pick(event.target.value)} data-testid="opponent-select">
          {room.mode === 'practice' && <option value={openSage.id}>Open Sage · Full strength</option>}
          {roster.map(item => <option key={item.id} value={item.id}>{item.name} · {strengthBand(item.strength)?.name ?? 'Style opponent'}</option>)}
        </select>
      </label>
      <p className={styles.note}>{profiled?.description || (opponent.id === 'open-sage' ? 'The original engine at full strength.' : defaultOpponent.description)}</p>
      {room.mode === 'career' ? (
        <div className={styles.stat}><span>Five-point match</span><strong>{ratings?.rating ?? startingRating} rating</strong></div>
      ) : <>
        <label className={styles.field}>
          Match length
          <select value={points} onChange={event => setPoints(Number(event.target.value) as MatchLength)}>
            {matchLengths.map(length => <option key={length} value={length}>{length} {length === 1 ? 'point' : 'points'}</option>)}
          </select>
        </label>
        {profiled && <label className={styles.field}>
          <span>Strength <output>{Math.round(strength * 100)}%</output></span>
          <input type="range" aria-label="Opponent strength" min={0} max={100} value={Math.round(strength * 100)} onChange={event => setStrength(Number(event.target.value) / 100)} />
        </label>}
        <label className={styles.check}><input type="checkbox" checked={manual} onChange={event => setManual(event.target.checked)} /> Enter physical dice rolls</label>
      </>}
      <button className={styles.primary} type="submit" disabled={!room.snapshot || room.busy} data-testid="start-match">Start match</button>
    </form>
  );
}

function MatchReviewPanel({ room, matchId }: { room: Room; matchId: string }) {
  const [reviewing, setReviewing] = useState(false);
  const [reviewError, setReviewError] = useState(false);
  const pending = room.snapshot?.jobs.filter(job => job.matchId === matchId) ?? [];
  const reviewed = room.snapshot?.reviews[matchId] ?? [];

  async function review() {
    if (!room.storage || reviewing) return;
    setReviewing(true);
    setReviewError(false);
    try {
      for (const job of pending) {
        const decision = await analyzePreparedDecision(job.decision, { retryEngineErrors: true });
        await room.storage.completeReview(job, decision);
      }
    } catch {
      setReviewError(true);
    } finally {
      setReviewing(false);
    }
  }

  return <>
    {(pending.length > 0 || reviewing) && <button className={styles.secondary} type="button" disabled={reviewing} onClick={() => void review()}>
      {reviewing ? 'Reviewing decisions…' : 'Review my decisions'}
    </button>}
    {reviewError && <p className={styles.note} role="alert">Analysis could not finish. Your match is still saved.</p>}
    {reviewed.length > 0 && <MatchReview decisions={reviewed} />}
  </>;
}

function SessionCard({ room, match, rival }: { room: Room; match: MatchState; rival: string }) {
  const game = match.game;
  const record = room.snapshot?.history.find(item => item.id === match.id);
  const profile = getRosterOpponent(match.profileId);

  return <section className={styles.card}>
    <div>
      <p className={styles.kicker}>{room.winner ? 'Match result' : 'Opponent'}</p>
      <h2>{rival}</h2>
    </div>
    <p className={styles.note}>{profile?.profile.title ?? 'Original engine'}{profile ? ` · ${strengthBand(profile.strength)?.name ?? 'Rated opponent'}` : ''}</p>
    {profile && <p className={styles.note}>{profile.description}</p>}
    <div className={styles.stat}><span>Game</span><strong>{match.gameNumber}</strong></div>
    {record?.ratingAfter !== undefined && <div className={styles.stat}><span>Career rating</span><strong>{record.ratingAfter}</strong></div>}
    {room.winner ? <MatchReviewPanel room={room} matchId={match.id} /> : <details className={styles.details}>
      <summary>Match options</summary>
      {room.canFinish && !room.finish && <button
        type="button" className={styles.secondary}
        onClick={room.requestFinish}
        disabled={room.busy || room.opponentThinking}
      >
        {room.guaranteed ? 'Finish guaranteed game' : 'Assisted finish'}
      </button>}
      {room.mode === 'practice' && !match.offerBy && !match.result && <button className={styles.secondary} type="button" disabled={room.busy || room.opponentThinking || game.phase === 'finished'} onClick={() => void room.action({ type: 'resign-game', side: 'player' })}>Concede this game</button>}
      <details className={styles.details}>
        <summary>Resign this match</summary>
        <p className={styles.note}>{room.mode === 'career' ? 'A rated resignation counts as a Career loss.' : 'This records a Practice loss.'}</p>
        <button className={styles.secondary} type="button" disabled={room.busy || room.opponentThinking} onClick={() => void room.resign()}>Confirm resignation</button>
      </details>
    </details>}
  </section>;
}

function MatchReview({ decisions }: { decisions: ReviewDecision[] }) {
  const largest = [...decisions].sort((a, b) => b.equityLoss - a.equityLoss).slice(0, 3);
  return <div className={styles.review}>
    <h3>Review</h3>
    {largest.map(decision => <div key={decision.id}>
      <strong>{decision.action} → {decision.alternative}</strong>
      <p className={styles.note}>{decision.kind === 'checker' ? 'Checker play' : 'Cube decision'} · Estimated loss {decision.equityLoss.toFixed(3)}</p>
    </div>)}
  </div>;
}

function RatingTrend({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const maximum = Math.max(...values) + 5;
  const minimum = Math.min(...values) - 5;
  const graph = values.map((rating, index) =>
    `${(index / (values.length - 1)) * 320},${68 - ((rating - minimum) / (maximum - minimum)) * 64}`,
  ).join(' ');
  return <figure className={styles.ratingTrend}>
    <figcaption>Career rating · last {values.length - 1} results</figcaption>
    <svg viewBox="0 0 320 72" preserveAspectRatio="none" role="img"
      aria-label={`Rating history starts at ${values[0]} and ends at ${values.at(-1)}`}>
      <path d="M0 68H320M0 36H320M0 4H320" stroke="var(--line)" />
      <polyline points={graph} fill="none" stroke="var(--accent)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  </figure>;
}

function CareerMilestones({ snapshot }: { snapshot?: Room['snapshot'] }) {
  const progress = useMemo(() => snapshot ? careerProgress(snapshot.history, {
    journals: snapshot.journals,
    reviews: snapshot.reviews,
    pendingReviewIds: snapshot.jobs.map(job => job.matchId),
    tournaments: snapshot.tournaments,
  }) : undefined, [snapshot]);
  if (!progress) return null;
  const rivalries = [...progress.byOpponent.values()].filter(series => series.matches > 1)
    .sort((a, b) => b.matches - a.matches).slice(0, 4);
  return <>
    <div className={styles.recordStats}>
      <span><strong>{localRank(progress.rating).name}</strong> rank</span>
      <span><strong>{progress.peak}</strong> peak rating</span>
      <span><strong>{progress.defeated} / {roster.length}</strong> opponents defeated</span>
    </div>
    <details className={styles.details}>
      <summary>Milestones and rivals</summary>
      <div className={styles.milestones}>
        {progress.collection.map(tier => <label key={tier.name}>
          {tier.name} · {tier.defeated} of {tier.total} defeated
          <progress value={tier.defeated} max={tier.total} />
        </label>)}
      </div>
      {progress.longestWinStreak > 0 && <p className={styles.note}>Longest win streak: {progress.longestWinStreak}</p>}
      {progress.strongestWin && <p className={styles.note}>Strongest win: {progress.strongestWin.opponentName}</p>}
      {progress.achievements.length > 0 && <p className={styles.note}>Achievements: {progress.achievements.map(item => item.name).join(' · ')}</p>}
      {rivalries.length > 0 && <ul>{rivalries.map(series => <li key={series.latest.opponentId}>
        <span>{series.latest.opponentName}{series.nemesis ? ' · Nemesis' : ''}</span><strong>{series.wins}–{series.losses}</strong>
      </li>)}</ul>}
    </details>
  </>;
}

function History({ room }: { room: Room }) {
  const [selected, setSelected] = useState<string>();
  const [reviewId, setReviewId] = useState<string>();
  const [limit, setLimit] = useState(8);
  const records = useMemo(
    () => room.snapshot?.history.filter(record => record.mode === room.mode).reverse() ?? [],
    [room.mode, room.snapshot?.history],
  );
  const totals = careerStats([...records].reverse());
  const archive = selected ? room.snapshot?.journals[selected] : undefined;
  const rated = records.filter(record => record.ratingAfter !== undefined).slice(0, 18).reverse();
  const line = rated.length ? [rated[0].ratingBefore ?? startingRating, ...rated.map(record => record.ratingAfter!)] : [];
  const dice = useMemo(() => diceStatistics(
    Object.values(room.snapshot?.journals ?? {}).filter(item => item.mode === room.mode),
  ).all, [room.mode, room.snapshot?.journals]);
  return <section id="match-history" className={styles.history} aria-label={`${modeNames[room.mode]} history`}>
    <h2>{modeNames[room.mode]} history</h2>
    <div className={styles.recordStats}>
      <span><strong>{totals.matches}</strong> matches</span>
      <span><strong>{totals.games}</strong> games</span>
      <span><strong>{totals.wins}–{totals.losses}</strong> record</span>
      {room.mode === 'career' && <span><strong>{totals.rating}</strong> rating</span>}
    </div>
    {room.mode === 'career' && <><RatingTrend values={line} /><CareerMilestones snapshot={room.snapshot} /></>}
    {!records.length ? <p className={styles.note}>Your finished matches appear here.</p> : <ul>{records.slice(0, limit).map(record => <li key={record.id}>
      <span>{record.opponentName}</span>
      <strong>{record.winner === 'player' ? 'Won' : 'Lost'} {record.score.player}–{record.score.opponent}</strong>
      {record.ratingAfter !== undefined && <span>{record.ratingAfter} rating</span>}
      {room.snapshot?.journals[record.id] && <button className={styles.secondary} type="button" onClick={() => setSelected(record.id)}
        aria-label={`Replay match against ${record.opponentName}`}>Replay</button>}
      {(room.snapshot?.reviews[record.id]?.length || room.snapshot?.jobs.some(job => job.matchId === record.id)) ? (
        <button className={styles.secondary} type="button" onClick={() => setReviewId(reviewId === record.id ? undefined : record.id)}
          aria-pressed={reviewId === record.id} aria-label={`Review match against ${record.opponentName}`}>Review</button>
      ) : null}
    </li>)}</ul>}
    {records.length > limit && <button className={styles.secondary} type="button" onClick={() => setLimit(limit + 8)}>More matches</button>}
    {archive && <Replay key={selected} journal={archive} theme={room.settings.theme} onClose={() => setSelected(undefined)} />}
    {reviewId && <MatchReviewPanel key={reviewId} room={room} matchId={reviewId} />}
    {dice.dice > 0 && <details className={styles.details}>
      <summary>Dice statistics</summary>
      <p className={styles.note}>{dice.dice} recorded dice · Average {dice.average?.toFixed(2)} · Each face has a 1 in 6 chance.</p>
      <div className={styles.recordStats}>
        {dice.distribution.map((count, index) => <span key={index}><strong>{index + 1}</strong> {count}</span>)}
      </div>
    </details>}
  </section>;
}

function Replay({ journal, theme, onClose }: { journal: MatchJournal; theme: WebSettings['theme']; onClose: () => void }) {
  const frames = useMemo(() => replayMatch(journal), [journal]);
  const [frame, setFrame] = useState(0);
  const active = frames[frame];
  if (!active) return null;
  return <section className={styles.replay} aria-label="Match replay">
    <div className={styles.stat}>
      <h3>{journal.opponent.name} replay</h3>
      <button type="button" className={styles.secondary} onClick={onClose}>Close replay</button>
    </div>
    {!journal.complete && <p className={styles.note}>Only recorded moves are available for this match.</p>}
    <Board position={active.match.game.board} theme={theme} />
    <p className={styles.note} role="status">{active.label} · {frame + 1} of {frames.length}</p>
    <div className={styles.actions}>
      <button type="button" className={styles.secondary} onClick={() => setFrame(frame - 1)} disabled={frame === 0}>Previous action</button>
      <button type="button" className={styles.primary} onClick={() => setFrame(frame + 1)} disabled={frame >= frames.length - 1}>Next action</button>
    </div>
  </section>;
}

function PlaySettings({ room }: { room: Room }) {
  const { settings, updateSettings } = room;
  return (
    <section id="play-settings" className={styles.history} aria-label="Play settings">
      <h2>Settings</h2>
      <div className={styles.settingsGrid}>
        <label className={styles.field}>Board finish
          <select value={settings.theme} onChange={event => updateSettings({ theme: event.target.value as WebSettings['theme'] })}>
            <option value="classic">Classic wood</option>
            <option value="walnut">Walnut</option>
            <option value="obsidian">Obsidian</option>
            <option value="ivory">Ivory</option>
          </select>
        </label>
        <label className={styles.field}>Opponent pace
          <select value={settings.pace} onChange={event => updateSettings({ pace: event.target.value as WebSettings['pace'] })}>
            <option value="natural">Natural</option>
            <option value="faster">Faster</option>
            <option value="slower">Slower</option>
            <option value="instant">Instant</option>
          </select>
        </label>
        <label className={styles.check}><input type="checkbox" checked={settings.legalMoves}
          onChange={event => updateSettings({ legalMoves: event.target.checked })} /> Highlight legal moves</label>
        <label className={styles.check}><input type="checkbox" checked={settings.autoRoll}
          onChange={event => updateSettings({ autoRoll: event.target.checked })} /> Automatically roll when the cube is unavailable</label>
      </div>
      <OfflineControls />
      <LocalData storage={room.storage} unavailable={room.busy || room.opponentThinking || !!room.finish} />
      <details className={styles.details}>
        <summary>About and support</summary>
        <ArkadiumCredit className={`${styles.note} ${styles.resourceLinks}`} />
        <nav className={styles.resourceLinks} aria-label="Game resources">
          <Link href="/support" prefetch={false}>Support</Link>
          <Link href="/privacy" prefetch={false}>Privacy policy</Link>
          <a href="/third-party-notices.txt">Website dependency notices</a>
          <a href="/engine/NOTICE.txt">Open Sage and browser runtime notices</a>
        </nav>
      </details>
    </section>
  );
}

export function PlayRoom() {
  const parameters = useSearchParams();
  const mode: CareerMode = parameters.get('mode') === 'career' ? 'career' : 'practice';
  const picked = parameters.get('opponent');
  const initialOpponent = mode === 'practice' && picked === 'open-sage'
    ? picked
    : getRosterOpponent(picked ?? undefined)?.id ?? defaultOpponent.id;
  const room = usePlayRoom(mode);
  const [insightsOpen, setInsightsOpen] = useState(false);
  const match = room.match;
  const rival = room.rival?.name ?? getRosterOpponent(initialOpponent)?.name ?? 'Open Sage';
  const cube = match?.cube;
  const setupOpponent = picked ? initialOpponent : match?.profileId ?? initialOpponent;
  const priorMatchId = useRef<string | undefined>(undefined);
  useLayoutEffect(() => {
    if (match?.id && priorMatchId.current !== match.id) window.scrollTo({ top: 0, behavior: 'instant' });
    priorMatchId.current = match?.id;
  }, [match?.id]);

  return (
    <main className={styles.room} data-active={!!match || undefined}>
      <a className={styles.skip} href={match && !room.winner ? '#backgammon-table' : '#game-setup'}>Skip to game</a>
      <div className={styles.stage}>
        <header className={styles.top}>
          <Link href="/" className={styles.brand} aria-label="Matchroom home"><span aria-hidden="true">◆</span> Matchroom</Link>
          <nav className={styles.navigation} aria-label="Matchroom">
            <a href="#player-insights" onClick={() => setInsightsOpen(true)}>Insights</a>
            <a href="#match-history">History</a>
            <a href="#play-settings">Settings</a>
          </nav>
        </header>
        <div className={styles.intro}>
          <div>
            <h1>The board</h1>
            <p>Local backgammon against the Matchroom roster.</p>
          </div>
          <div role="group" aria-label="Game mode" className={styles.modes}>
            {(['practice', 'career'] as const).map(option => <button type="button"
              key={option} aria-pressed={room.mode === option} data-testid={`mode-${option}`}
              disabled={room.busy} onClick={() => room.selectMode(option)}>{modeNames[option]}</button>)}
          </div>
        </div>
        {room.error && <div role="alert" className={styles.error}>
          <span>{room.error}</span>
          <button className={styles.secondary} type="button" onClick={room.retry}>Retry</button>
        </div>}
        <section className={styles.table} id="backgammon-table" tabIndex={-1} aria-label="Backgammon table">
          <div className={styles.scoreboard}>
            <RoundScore name="You" score={match?.score.player ?? 0} side="player" />
            <div className={styles.matchMeta}>
              <span>{match ? `First to ${match.target}` : modeNames[room.mode]}</span>
              {match && <span>Game {match.gameNumber}</span>}
              {cube && <span data-testid="cube-status" aria-label={cube.owner ? `Cube ${cube.value}, ${cube.owner === 'player' ? 'yours' : rival + '’s'}` : `Cube ${cube.value}, centered`}>
                {match.crawford === 'active' ? 'Crawford' : match.target === 1 ? 'No cube' : `Cube ${cube.value}${cube.owner ? cube.owner === 'player' ? ' · Yours' : ' · Opponent' : ''}`}
              </span>}
            </div>
            <RoundScore name={rival} score={match?.score.opponent ?? 0} side="opponent" />
          </div>
          <div className={styles.boardSpace}><Board position={room.position ?? initialBoard}
            theme={room.settings.theme}
            selected={room.selected}
            sources={room.sources}
            destinations={room.destinations}
            hideHints={!room.settings.legalMoves}
            flight={room.flight}
            lastMove={room.lastMove}
            onSpot={room.playerMoving && !room.finish ? spot => void room.tapSpot(spot) : undefined}
          /></div>
          {match && <MatchControls room={room} rival={rival} />}
        </section>
      </div>
      <aside className={styles.sidebar} id="game-setup" aria-label="Match setup and options" tabIndex={-1}>
        {match && <SessionCard key={match.id} room={room} match={match} rival={rival} />}
        {(!match || room.winner) && <MatchSetup key={`${room.mode}:${setupOpponent}`} room={room} initialOpponent={setupOpponent} />}
      </aside>
      <PlayerInsights room={room} open={insightsOpen} onOpen={() => setInsightsOpen(true)} />
      <History key={room.mode} room={room} />
      <PlaySettings room={room} />
    </main>
  );
}
