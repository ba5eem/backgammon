import { getRosterOpponent, roster, tierNames } from '../opponents/roster';
import {
  observedGameResults,
  recordedForeground,
  type MatchJournal,
} from '../game/matchJournal';
import { type ReviewDecision } from './decisionQuality';
import { startingRating, type MatchRecord } from './progression';
import { type Tournament } from './tournaments';

const referenceRatings = tierNames.map(
  (_, tier) => roster.find(opponent => opponent.tier === tier)!.rating,
);
function midpoint(first: number, second: number) {
  return Math.ceil((first + second) / 2);
}

// Matchroom ranks use the three measured opponent references and their midpoints.
// These bands classify the player's rating without changing opponent calibration.
export const careerRanks = [
  { name: 'Novice', mark: 'Ⅰ', minimum: -Infinity },
  { name: 'Apprentice', mark: 'Ⅱ', minimum: referenceRatings[0] },
  {
    name: 'Club Player',
    mark: 'Ⅲ',
    minimum: midpoint(referenceRatings[0], referenceRatings[1]),
  },
  { name: 'Contender', mark: 'Ⅳ', minimum: referenceRatings[1] },
  {
    name: 'Advanced',
    mark: 'Ⅴ',
    minimum: midpoint(referenceRatings[1], referenceRatings[2]),
  },
  { name: 'Expert', mark: 'Ⅵ', minimum: referenceRatings[2] },
] as const;

export function localRank(rating: number) {
  for (let index = careerRanks.length - 1; index > 0; index -= 1) {
    if (rating >= careerRanks[index].minimum) return careerRanks[index];
  }
  return careerRanks[0];
}

export type HeadToHead = {
  matches: number;
  wins: number;
  losses: number;
  firstWin?: number;
  latest: MatchRecord;
  streak: number;
  nemesis: boolean;
};

export type Achievement = {
  id: string;
  name: string;
  unlockedAt: number;
  matchId: string;
};

type ProgressDetails = {
  journals?: Readonly<Record<string, MatchJournal>>;
  reviews?: Readonly<Record<string, ReviewDecision[]>>;
  pendingReviewIds?: readonly string[];
  tournaments?: readonly Tournament[];
};

export function careerProgress(
  history: readonly MatchRecord[],
  {
    journals,
    reviews,
    pendingReviewIds = [],
    tournaments = [],
  }: ProgressDetails = {},
) {
  const byOpponent = new Map<string, HeadToHead>();
  const collection = tierNames.map((name, tier) => ({
    name,
    total: roster.filter(opponent => opponent.tier === tier).length,
    played: 0,
    defeated: 0,
  }));
  const achievements = new Map<string, Achievement>();
  const seen = new Set<string>();
  const rated: MatchRecord[] = [];
  const ratings: number[] = [];
  const pending = new Set(pendingReviewIds);
  let wins = 0;
  let games = 0;
  let winStreak = 0;
  let longestWinStreak = 0;
  let rating = startingRating;
  let peak = startingRating;
  let defeated = 0;
  let strongestWin: MatchRecord | undefined;
  let strongestRating = -Infinity;

  for (const match of history) {
    if (match.mode !== 'career' || seen.has(match.id)) continue;
    seen.add(match.id);
    rated.push(match);
    const won = match.winner === 'player';
    const prior = byOpponent.get(match.opponentId);
    const matches = (prior?.matches ?? 0) + 1;
    const seriesWins = (prior?.wins ?? 0) + Number(won);
    const losses = matches - seriesWins;
    const streak = prior?.streak ?? 0;
    byOpponent.set(match.opponentId, {
      matches,
      wins: seriesWins,
      losses,
      firstWin: prior?.firstWin ?? (won ? match.endedAt : undefined),
      latest: match,
      streak: won ? Math.max(0, streak) + 1 : Math.min(0, streak) - 1,
      nemesis: matches >= 4 && losses >= 3 && losses / matches >= 0.75,
    });
    const opponent = getRosterOpponent(match.opponentId);
    const tier = opponent ? collection[opponent.tier] : undefined;
    if (tier && !prior) tier.played += 1;
    rating = match.ratingAfter ?? rating;
    if (match.ratingAfter !== undefined) ratings.push(match.ratingAfter);
    peak = Math.max(peak, rating);
    games += match.games;
    winStreak = won ? winStreak + 1 : 0;
    longestWinStreak = Math.max(longestWinStreak, winStreak);

    function award(id: string, name: string) {
      if (!achievements.has(id))
        achievements.set(id, {
          id,
          name,
          unlockedAt: match.endedAt,
          matchId: match.id,
        });
    }

    if (rating >= referenceRatings[2])
      award('expert-rank', 'Master Competitor');
    const journal = journals?.[match.id];
    const documented = journal ? observedGameResults([journal]) : [];
    if (
      documented.some(
        game => game.winner === 'player' && game.reason === 'gammon',
      )
    )
      award('gammon-specialist', 'Gammon Specialist');
    if (
      documented.some(
        game => game.winner === 'player' && game.reason === 'backgammon',
      )
    )
      award('backgammon-specialist', 'Backgammon Specialist');
    if (!pending.has(match.id)) {
      const checker = (reviews?.[match.id] ?? []).filter(
        item => item.kind === 'checker',
      );
      if (
        checker.length >= 20 &&
        new Set(checker.map(item => item.reference)).size === 1 &&
        checker.reduce((sum, item) => sum + item.equityLoss, 0) /
          checker.length <=
          0.01
      )
        award('precision', 'Precision');
    }
    if (!won) continue;
    wins += 1;
    award('first-victory', 'First Victory');
    if (winStreak >= 10) award('unstoppable', 'Unstoppable');
    if (prior?.nemesis) award('rivalry-breaker', 'Rivalry Breaker');
    if (journal?.complete) {
      let lead = journal.initial.score.opponent - journal.initial.score.player;
      if (
        documented.some(game => {
          lead += game.winner === 'opponent' ? game.points : -game.points;
          return lead >= 3;
        })
      )
        award('comeback', 'Comeback King');
    }
    if (
      tournaments.some(
        item =>
          item.status === 'won' &&
          item.rounds.at(-1)?.some(pair => pair.matchId === match.id),
      )
    )
      award('tournament-champion', 'Champion');
    const opponentRating = match.opponentRating ?? opponent?.rating;
    if (opponentRating !== undefined) {
      if (
        match.ratingBefore !== undefined &&
        opponentRating - match.ratingBefore >= 85
      )
        award('giant-slayer', 'Giant Slayer');
      if (opponentRating > strongestRating) {
        strongestRating = opponentRating;
        strongestWin = match;
      }
    }
    if (tier && !prior?.wins) {
      tier.defeated += 1;
      defeated += 1;
      if (tier.defeated === tier.total)
        award(`clean-sweep-${opponent!.tier}`, `Clean Sweep · ${tier.name}`);
      if (defeated >= 50) award('collector', 'The Collector');
      if (defeated === roster.length) award('conqueror', 'Conqueror');
    }
  }
  return {
    byOpponent,
    collection,
    achievements: [...achievements.values()],
    rated,
    ratings,
    rating,
    peak,
    games,
    wins,
    losses: seen.size - wins,
    matches: seen.size,
    defeated,
    winStreak,
    longestWinStreak,
    strongestWin,
    tournamentCount: tournaments.length,
    tournamentWins: tournaments.filter(item => item.status === 'won').length,
    encountered: collection.reduce((count, tier) => count + tier.played, 0),
  };
}

export function gameBreakdown(
  records: readonly MatchRecord[],
  journals: Readonly<Record<string, MatchJournal>>,
) {
  const recorded = records.flatMap(record =>
    journals[record.id] ? [journals[record.id]] : [],
  );
  const observations = observedGameResults(recorded);
  return {
    foregroundMs: recordedForeground(recorded),
    documented: observations.length,
    won: observations.filter(game => game.winner === 'player').length,
    lost: observations.filter(game => game.winner === 'opponent').length,
    gammons: observations.filter(
      game => game.winner === 'player' && game.reason === 'gammon',
    ).length,
    backgammons: observations.filter(
      game => game.winner === 'player' && game.reason === 'backgammon',
    ).length,
    autoFinished: observations.filter(game => game.automation).length,
    resigned: records.filter(match => match.resigned).length,
    manualMatches: records.filter(
      match => journals[match.id]?.initial.manualDice,
    ).length,
  };
}

export function recommendOpponents(
  rating: number,
  series: ReadonlyMap<string, HeadToHead>,
) {
  const ranked = [...roster].sort(
    (a, b) =>
      Math.abs(a.rating - rating) - Math.abs(b.rating - rating) ||
      (series.get(a.id)?.latest.endedAt ?? 0) -
        (series.get(b.id)?.latest.endedAt ?? 0),
  );
  const rivals = [...series.values()]
    .filter(record => record.matches >= 3)
    .sort(
      (a, b) =>
        Number(b.nemesis) - Number(a.nemesis) ||
        b.matches - a.matches ||
        Math.abs(a.wins - a.losses) - Math.abs(b.wins - b.losses) ||
        b.latest.endedAt - a.latest.endedAt,
    );
  return {
    quick: ranked[0],
    challenge: ranked.find(item => item.rating >= rating + 85),
    rivals,
  };
}

export function dailyOpponent(day: string) {
  return roster[
    Array.from(day).reduce(
      (hash, character) => (hash * 31 + character.charCodeAt(0)) % 4294967296,
      0,
    ) % roster.length
  ];
}
