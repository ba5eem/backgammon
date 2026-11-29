import type { Board } from '../game/rules';
import { legalTurns } from '../game/rules';
import type { MatchJournal } from '../game/matchJournal';
import type { Lesson } from '../game/trainingLessons';
import type { ReviewDecision } from './decisionQuality';
import { startingRating, type CareerMode, type MatchRecord } from './progression';

export const insightsMatchLimit = 10;
export const insightMistakeThreshold = 0.04;

const topics = {
  opening: { label: 'Opening', tip: 'Look for a strong home-board point before committing to a running play.', lessonId: 'opening' },
  contact: { label: 'Contact play', tip: 'Compare the value of hitting with the cost of leaving an exposed checker. Look at the opponent’s next roll.', lessonId: 'contact' },
  bar: { label: 'Bar entry', tip: 'Enter from the bar first. If more than one entry is legal, compare what each leaves for your other die.', lessonId: 'bar' },
  race: { label: 'Racing', tip: 'Compare the pip counts and keep checkers spread across useful points. A shorter race still needs efficient dice use.', lessonId: 'race' },
  bearoff: { label: 'Bearing off', tip: 'Check whether taking a checker off creates a gap that will waste later rolls.', lessonId: 'bear-off' },
  cube: { label: 'Doubling cube', tip: 'Consider the match score and cube ownership as well as the position. Compare the cost of waiting with doubling now.', lessonId: 'offer' },
} as const satisfies Record<string, { label: string; tip: string; lessonId: Lesson['id'] }>;

type Topic = keyof typeof topics;
type ObservedDecision = { matchId: string; decision: ReviewDecision };
type Summary = { count: number; average: number };
type Trend = { previous: Summary; recent: Summary };
type InsightInput = {
  mode: CareerMode;
  history: readonly MatchRecord[];
  reviews: Readonly<Record<string, readonly ReviewDecision[]>>;
  journals?: Readonly<Record<string, MatchJournal>>;
  pendingMatchIds?: readonly string[];
};

function contact(board: Board) {
  const firstOpponent = board.points.findIndex(checkers => checkers < 0);
  return board.bar.player > 0 || board.bar.opponent > 0 ||
    (firstOpponent >= 0 && board.points.some((checkers, index) => index > firstOpponent && checkers > 0));
}

function topicFor(decision: ReviewDecision): Topic {
  if (decision.kind === 'cube') return 'cube';
  const { board } = decision.position;
  if (board.bar.player) return 'bar';
  if (decision.turn < 2) return 'opening';
  if (board.points.every((checkers, index) => checkers <= 0 || index < 6)) return 'bearoff';
  return contact(board) ? 'contact' : 'race';
}

function summarize(items: readonly ObservedDecision[]): Summary | undefined {
  if (!items.length) return;
  return {
    count: items.length,
    average: items.reduce((sum, { decision }) => sum + decision.equityLoss, 0) / items.length,
  };
}

function trend(matches: readonly ObservedDecision[][], kind: ReviewDecision['kind']): Trend | undefined {
  const byMatch = matches.map(plays => plays.filter(({ decision }) => decision.kind === kind)).filter(plays => plays.length);
  const half = Math.floor(byMatch.length / 2);
  if (half < 2) return;
  const previous = summarize(byMatch.slice(-2 * half, -half).flat());
  const recent = summarize(byMatch.slice(-half).flat());
  if (previous && recent && previous.count >= 5 && recent.count >= 5) return { previous, recent };
}

const habits = [
  { id: 'hits', label: 'Hit an exposed checker', style: 'Looks for hits', changed: (before: Board, after: Board) => after.bar.opponent > before.bar.opponent },
  { id: 'points', label: 'Made a home-board point', style: 'Builds the home board', changed: (before: Board, after: Board) => after.points.slice(0, 6).some((count, i) => count >= 2 && before.points[i] < 2) },
  { id: 'blots', label: 'Left fewer single checkers', style: 'Keeps checkers covered', changed: (before: Board, after: Board) => after.points.filter(count => count === 1).length < before.points.filter(count => count === 1).length },
];

const habitEvidence = new WeakMap<ReviewDecision, (boolean | undefined)[]>();

function tendencies(sample: readonly ObservedDecision[]) {
  const records = habits.map(habit => ({ ...habit, choices: 0, opportunities: 0, matches: new Set<string>() }));
  const contactDecisions = sample.filter(({ decision }) => decision.kind === 'checker' && decision.position.dice && contact(decision.position.board)).slice(-18);
  for (const { matchId, decision } of contactDecisions) {
    const { board, dice } = decision.position;
    if (!dice) continue;
    let evidence = habitEvidence.get(decision);
    if (!evidence) {
      const turns = legalTurns(board, 'player', dice);
      const played = turns.find(turn => turn.steps.map(({ from, to }) => `${from}/${to}`).join(' ') === decision.action);
      evidence = played ? habits.map(habit => {
        const observed = habit.changed(board, played.board);
        return turns.some(turn => habit.changed(board, turn.board) !== observed) ? observed : undefined;
      }) : [];
      habitEvidence.set(decision, evidence);
    }
    evidence.forEach((choice, index) => {
      if (choice === undefined) return;
      const habit = records[index];
      habit.choices += Number(choice);
      habit.opportunities++;
      habit.matches.add(matchId);
    });
  }
  return records.filter(item => item.opportunities >= 4 && item.matches.size >= 2)
    .map(({ id, label, style, choices, opportunities }) => ({ id, label, style, choices, opportunities }));
}

export function playerInsights({ mode, history, reviews, journals, pendingMatchIds = [] }: InsightInput) {
  const pending = new Set(pendingMatchIds);
  const unique = new Map(history.filter(match => match.mode === mode).map(match => [match.id, match]));
  const chronological = [...unique.values()].sort((a, b) => a.endedAt - b.endedAt);
  const rated = mode === 'career' ? chronological.filter(match => match.ratingAfter !== undefined).slice(-insightsMatchLimit) : [];
  const rating = rated.length
    ? [rated[0].ratingBefore ?? startingRating, ...rated.map(match => match.ratingAfter!)]
    : [];
  const matches = chronological.filter(match => {
      const journal = journals?.[match.id];
      return !journal?.initial.manualDice && !journal?.entries.some(entry => entry.kind === 'actions' && (entry.automation || entry.roll?.source === 'manual'));
    }).slice(-insightsMatchLimit);
  const seen = new Set<string>();
  const analyzed = matches.map(match => pending.has(match.id) ? [] :
    [...(reviews[match.id] ?? [])]
      .sort((a, b) => a.gameNumber - b.gameNumber || a.turn - b.turn)
      .flatMap(decision => {
        if (seen.has(decision.id) || !Number.isFinite(decision.equityLoss) || decision.equityLoss < 0) return [];
        seen.add(decision.id);
        return [{ matchId: match.id, decision }];
      }),
  );
  const reference = analyzed.flat().at(-1)?.decision.reference;
  const comparable = analyzed.map(items => items.filter(({ decision }) => decision.reference === reference));
  const sample = comparable.flat();
  const groups = new Map<Topic, ObservedDecision[]>();
  for (const item of sample) {
    const id = topicFor(item.decision);
    const group = groups.get(id) ?? [];
    group.push(item);
    groups.set(id, group);
  }
  const skill = [...groups].map(([id, items]) => {
    const mistakes = items.filter(item => item.decision.equityLoss >= insightMistakeThreshold);
    const example = mistakes.reduce<ObservedDecision | undefined>(
      (highest, item) => !highest || item.decision.equityLoss > highest.decision.equityLoss ? item : highest, undefined,
    );
    const response = id === 'cube' && ['Take', 'Pass'].includes(example?.decision.action ?? '');
    return {
      id, ...topics[id], ...(response && {
        lessonId: 'response' as const,
        tip: 'Compare what a pass costs at this score with playing on for twice the stakes. A take also gives you control of the cube.',
      }),
      ...summarize(items)!,
      matchCount: new Set(items.map(item => item.matchId)).size,
      mistakeMatches: new Set(mistakes.map(item => item.matchId)).size,
      mistakes: mistakes.length, example,
    };
  });
  const focus = skill.filter(item => item.mistakeMatches >= 2)
    .sort((a, b) => b.average - a.average || b.mistakes - a.mistakes)[0];
  const strength = skill.filter(item => item.count >= 5 && item.matchCount >= 2 && item.average <= 0.025)
    .sort((a, b) => a.average - b.average || b.count - a.count)[0];
  const playingTendencies = tendencies(sample);
  const styleLead = playingTendencies.filter(item => item.opportunities >= 5 && item.choices / item.opportunities >= 2 / 3)
    .sort((a, b) => b.choices / b.opportunities - a.choices / a.opportunities || b.opportunities - a.opportunities)[0];
  return {
    matches: matches.length,
    reviewedMatches: comparable.filter(items => items.length).length,
    pendingMatches: matches.filter(match => pending.has(match.id)).length,
    recentMatchIds: matches.map(match => match.id),
    reference, focus, strength, skill,
    checker: summarize(sample.filter(item => item.decision.kind === 'checker')),
    cube: summarize(sample.filter(item => item.decision.kind === 'cube')),
    checkerTrend: trend(comparable, 'checker'),
    cubeTrend: trend(comparable, 'cube'),
    tendencies: playingTendencies, styleLead, rating,
  };
}

export type PlayerInsights = ReturnType<typeof playerInsights>;
