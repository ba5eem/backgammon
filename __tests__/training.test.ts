import { applyMatch } from '../src/game/match';
import { legalContinuations } from '../src/game/state';
import { trainingLessons, trainingPosition } from '../src/game/trainingLessons';
import { validMatch } from '../src/storage/activeMatch';

test('training lessons use valid positions and the normal move/cube rules', () => {
  for (const lesson of trainingLessons) {
    const match = trainingPosition(lesson);
    expect(validMatch(match)).toBe(true);
    const moves = legalContinuations(match.game);
    if (lesson.id === 'bar')
      expect(moves).toEqual([{ from: 'bar', to: 20, die: 5 }]);
    if (lesson.kind === 'checker') expect(moves.length).toBeGreaterThan(0);
    if (lesson.id === 'offer')
      expect(applyMatch(match, { type: 'offer', side: 'player' }).offerBy).toBe(
        'player',
      );
    if (lesson.id === 'response')
      expect(applyMatch(match, { type: 'take', side: 'player' }).cube).toEqual({
        owner: 'player',
        value: 2,
      });
  }
});
