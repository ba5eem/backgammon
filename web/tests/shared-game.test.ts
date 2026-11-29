import assert from 'node:assert/strict';
import test from 'node:test';
import { applyMatch, createMatch, matchWinner } from '@core/game/match';
import { legalTurns } from '@core/game/rules';
import { applyCareerResult, careerStats, openSage } from '@core/career/progression';

test('browser imports the same rules, opening dice and legal move tree as iOS', () => {
  const match = createMatch('web-rules', 3);
  const next = applyMatch(match, { type: 'game', action: { type: 'roll', dice: [3, 1] } });
  assert.equal(next.game.phase, 'move');
  const turns = legalTurns(next.game.board, next.game.side, next.game.dice);
  assert.ok(turns.length > 1 && turns.every(turn => turn.steps.length === 2));
  assert.equal(applyMatch(next, { type: 'game', action: { type: 'move', from: 1, to: 23 } }), next);
});

test('browser scored match applies the same cube and career result calculation', () => {
  const open = createMatch('web-cube', 3);
  const match = { ...open, score: { player: 2, opponent: 0 }, game: {
    phase: 'roll' as const, side: 'player' as const, turn: 1, board: open.game.board,
  }};
  assert.equal(applyMatch(match, { type: 'offer', side: 'player' }), match);
  const cubeMatch = { ...match, score: { player: 0, opponent: 0 }};
  const offered = applyMatch(cubeMatch, { type: 'offer', side: 'player' });
  const taken = applyMatch(offered, { type: 'take', side: 'opponent' });
  assert.equal(taken.cube.value, 2);
  assert.equal(taken.cube.owner, 'opponent');
  assert.equal(matchWinner(taken), null);
  const history = applyCareerResult([], {
    id: 'web-match', mode: 'career', opponent: openSage, winner: 'player',
    score: { player: 5, opponent: 2 }, games: 4, endedAt: 2, resigned: false,
  });
  assert.ok(careerStats(history).rating > 1200);
});
