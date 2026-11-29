import { playerInsights } from '../src/career/playerInsights';
import type { ReviewDecision } from '../src/career/decisionQuality';
import { applyCareerResult, openSage } from '../src/career/progression';
import { createMatch } from '../src/game/match';
import { createJournal } from '../src/game/matchJournal';
import { trainingLessons, trainingPosition } from '../src/game/trainingLessons';
import { startingBoard } from '../src/game/rules';

const results = ['old', 'recent', 'practice', 'assisted'].reduce(
  (history, id, index) => applyCareerResult(history, {
    id, mode: id === 'practice' ? 'practice' : 'career', winner: 'player',
    opponent: openSage, score: { player: 5, opponent: 1 }, games: 1,
    endedAt: index + 1, resigned: false,
  }), [] as ReturnType<typeof applyCareerResult>,
);

function decision(id: string, turn: number, loss: number): ReviewDecision {
  return {
    id, turn, gameNumber: 1, kind: 'checker', equityLoss: loss, reference: 'Sage 1-ply',
    position: { board: startingBoard(), dice: [3, 1], score: { player: 0, opponent: 0 }, cubeValue: 1 },
    action: '8/5 6/5', alternative: '8/5 6/5',
  };
}

test('measures repeated mistakes across matches while separating Practice and excluding automated Career matches', () => {
  const first = decision('old-0', 0, .14);
  const last = decision('recent-0', 0, .07);
  const insight = playerInsights({
    mode: 'career', history: results, reviews: {
      old: [first, first], recent: [last],
      practice: [decision('practice-0', 0, .5)], assisted: [decision('assisted-0', 0, .5)],
    },
    journals: {
      assisted: { ...createJournal('career', openSage, createMatch('assisted'), true), entries: [{
        kind: 'actions', actions: [], automation: 'assisted', at: 1,
      }] },
    },
  });
  expect(insight.checker?.count).toBe(2);
  expect(insight.focus).toMatchObject({ id: 'opening', mistakes: 2, matchCount: 2, example: { matchId: 'old' }, lessonId: 'opening' });
  expect(insight.strength).toBeUndefined();
  expect(insight.tendencies).toEqual([]);
});

test('compares two equal match windows only when the evaluator and sample size agree', () => {
  const matches = ['a', 'b', 'c', 'd'].map((id, index) => ({ ...results[0], id, endedAt: index }));
  const reviews = Object.fromEntries(matches.map(({ id }, index) => [
    id, Array.from({ length: 4 }, (_, turn) => decision(`${id}-${turn}`, turn + 3, index < 2 ? .06 : .01)),
  ]));
  const insight = playerInsights({ mode: 'career', history: matches, reviews });
  expect(insight.checkerTrend).toMatchObject({ previous: { count: 8 }, recent: { count: 8 } });
  expect(insight.checkerTrend?.recent.average).toBeCloseTo(.01);
  const changed = { ...reviews, d: reviews.d.map(item => ({ ...item, reference: 'Sage 2-ply' })) };
  expect(playerInsights({ mode: 'career', history: matches, reviews: changed }).checkerTrend).toBeUndefined();
});

test('counts pending matches even before reviews exist', () => {
  expect(playerInsights({ mode: 'practice', history: results, reviews: {}, pendingMatchIds: ['practice'] })).toMatchObject({
    matches: 1, pendingMatches: 1, reviewedMatches: 0, tendencies: [],
  });
});


test('describes a play style from optional hits across matches, not from wins or forced moves', () => {
  const lesson = trainingLessons.find(item => item.id === 'contact')!;
  const makeHit = (id: string): ReviewDecision => {
    const event = decision(id, 3, 0.015);
    return {
      ...event, action: '8/4 6/4',
      position: { ...event.position, board: trainingPosition(lesson).game.board, dice: [4, 2] },
    };
  };
  const inputs = {
    mode: 'career' as const,
    history: results.slice(0, 2),
    reviews: { old: [makeHit('old-a'), makeHit('old-b'), makeHit('old-c')], recent: [makeHit('recent-a'), makeHit('recent-b')] },
  };
  const insights = playerInsights(inputs);
  expect(insights.tendencies).toContainEqual({ id: 'hits', label: 'Hit an exposed checker', style: 'Looks for hits', choices: 5, opportunities: 5 });
  expect(insights.styleLead).toBeDefined();
  expect(insights.strength?.id).toBe('contact');
  expect(playerInsights({ ...inputs, history: inputs.history.slice(0, 1) }).styleLead).toBeUndefined();
});
