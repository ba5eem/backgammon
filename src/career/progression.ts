import { type Side } from '../game/rules';

export type CareerMode = 'career' | 'practice';
export type CareerOpponent = {
  id: string;
  name: string;
  rating: number;
  tier: number;
};
export type Completion = {
  id: string;
  mode: CareerMode;
  opponent: CareerOpponent;
  winner: Side;
  score: Record<Side, number>;
  games: number;
  endedAt: number;
  resigned: boolean;
};
export type MatchRecord = Omit<Completion, 'opponent'> & {
  opponentId: string;
  opponentName: string;
  opponentTier: number;
  opponentRating?: number;
  ratingBefore?: number;
  ratingAfter?: number;
};

export const startingRating = 1200;
export const openSage = {
  id: 'open-sage',
  name: 'Open Sage',
  rating: 1200,
  tier: 0,
};

export function careerStats(history: readonly MatchRecord[]) {
  let rating = startingRating;
  let peak = startingRating;
  let games = 0;
  let wins = 0;
  const firstWins = new Set<string>();
  const seen = new Set<string>();
  for (const record of history) {
    if (seen.has(record.id)) continue;
    seen.add(record.id);
    games += record.games;
    if (record.winner === 'player') wins += 1;
    if (record.mode !== 'career') continue;
    rating = record.ratingAfter ?? rating;
    peak = Math.max(peak, rating);
    if (record.winner === 'player') {
      firstWins.add(record.opponentId);
    }
  }
  return {
    rating,
    peak,
    firstWins: Array.from(firstWins),
    matches: seen.size,
    games,
    wins,
    losses: seen.size - wins,
  };
}

export function applyCareerResult(
  history: MatchRecord[],
  result: Completion,
): MatchRecord[] {
  if (history.some(record => record.id === result.id)) return history;
  const { opponent, ...outcome } = result;
  const record: MatchRecord = {
    ...outcome,
    opponentId: opponent.id,
    opponentName: opponent.name,
    opponentTier: opponent.tier,
    opponentRating: opponent.rating,
  };
  if (result.mode === 'career') {
    const { rating } = careerStats(history);
    const expected = 1 / (1 + 10 ** ((opponent.rating - rating) / 400));
    record.ratingBefore = rating;
    record.ratingAfter =
      rating + Math.round(24 * (Number(result.winner === 'player') - expected));
  }
  return [...history, record];
}
