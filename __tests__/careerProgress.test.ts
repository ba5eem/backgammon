import {
  careerProgress,
  dailyOpponent,
  localRank,
  recommendOpponents,
} from '../src/career/progress';
import { applyCareerResult, type Completion } from '../src/career/progression';
import { roster } from '../src/opponents/roster';

const beginner = roster[0];
const expert = roster.at(-1)!;
const result = (
  id: string,
  endedAt: number,
  winner: Completion['winner'],
  opponent = expert,
  mode: Completion['mode'] = 'career',
): Completion => ({
  id,
  mode,
  opponent,
  winner,
  score: { player: 3, opponent: 5 },
  games: 4,
  endedAt,
  resigned: false,
});

test('keeps a competitive collection and head-to-head independent of Practice', () => {
  let history = applyCareerResult(
    [],
    result('practice', 1, 'player', beginner, 'practice'),
  );
  for (const [index, winner] of [
    'opponent',
    'opponent',
    'opponent',
    'player',
  ].entries()) {
    history = applyCareerResult(
      history,
      result(`rated-${index}`, index + 2, winner as Completion['winner']),
    );
  }
  const progress = careerProgress([...history, history[2]]);
  expect(progress.matches).toBe(4);
  expect(progress.wins).toBe(1);
  expect(progress.longestWinStreak).toBe(1);
  expect(
    progress.collection.reduce((count, tier) => count + tier.defeated, 0),
  ).toBe(1);
  expect(progress.byOpponent.has(beginner.id)).toBe(false);
  expect(progress.byOpponent.get(expert.id)).toMatchObject({
    matches: 4,
    wins: 1,
    losses: 3,
    firstWin: 5,
    streak: 1,
    nemesis: true,
  });
  expect(progress.achievements).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        id: 'first-victory',
        unlockedAt: 5,
        matchId: 'rated-3',
      }),
      expect.objectContaining({
        id: 'giant-slayer',
        unlockedAt: 5,
        matchId: 'rated-3',
      }),
    ]),
  );
});

test('recommends calibrated tiers and generates repeatable daily opponents', () => {
  const { quick, challenge } = recommendOpponents(1200, new Map());
  expect(quick.tier).toBe(1);
  expect(challenge?.tier).toBe(2);
  expect(localRank(quick.rating).name).toBe('Contender');
  expect(localRank(challenge!.rating).name).toBe('Expert');
  expect(dailyOpponent('2026-11-27')).toEqual(dailyOpponent('2026-11-27'));
  expect(dailyOpponent('2026-11-28').id).not.toBe(
    dailyOpponent('2026-11-27').id,
  );
});

test.each([
  [1104, 'Novice'],
  [1105, 'Apprentice'],
  [1159, 'Apprentice'],
  [1160, 'Club Player'],
  [1214, 'Club Player'],
  [1215, 'Contender'],
  [1257, 'Contender'],
  [1258, 'Advanced'],
  [1299, 'Advanced'],
  [1300, 'Expert'],
] as const)(
  'uses calibrated anchors and midpoints for rank %i',
  (rating, name) => {
    expect(localRank(rating).name).toBe(name);
  },
);
