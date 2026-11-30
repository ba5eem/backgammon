import { getRosterOpponent, roster, tierNames } from '../src/opponents/roster';
import { pilotProfiles } from '../src/opponents/profiles';
import { chooseProfileBoard } from '../src/opponents/policy';

test('ships one hundred identifiable opponents with scouting and calibrated ratings', () => {
  expect(roster).toHaveLength(100);
  expect(new Set(roster.map(({ id }) => id)).size).toBe(100);
  expect(new Set(roster.map(({ name }) => name)).size).toBe(100);
  expect(new Set(roster.map(({ avatar }) => avatar)).size).toBe(100);
  expect(new Set(roster.map(({ personality }) => personality)).size).toBe(100);
  expect(
    new Set(roster.map(({ weights }) => JSON.stringify(weights))).size,
  ).toBe(100);
  for (const opponent of roster) {
    expect(opponent.description.trim()).not.toBe('');
    expect(opponent.avatar).toMatch(/^[A-Z]{1,3}$/);
    expect(opponent.weights).toHaveLength(5);
    expect(opponent.weights.every(Number.isFinite)).toBe(true);
    expect(opponent.strength).toBeGreaterThanOrEqual(0);
    expect(opponent.strength).toBeLessThanOrEqual(1);
    expect(tierNames[opponent.tier]).toBeDefined();
    expect(Number.isFinite(opponent.rating)).toBe(true);
  }
});

test('preserves the original pilot IDs and weights for saved matches', () => {
  for (const profile of pilotProfiles) {
    expect(getRosterOpponent(profile.id)).toMatchObject({
      id: profile.id,
      name: profile.name,
      weights: profile.weights,
    });
  }
  expect(getRosterOpponent(undefined)).toBeUndefined();
  expect(getRosterOpponent('unknown')).toBeUndefined();
});

test('the roster is ordered by calibrated tier and rating', () => {
  for (const [index, next] of roster.slice(1).entries()) {
    expect(roster[index].rating).toBeLessThanOrEqual(next.rating);
    expect(roster[index].tier).toBeLessThanOrEqual(next.tier);
  }
});

test('tightening a difficulty preset keeps the opponent personality and removes a weak option', () => {
  const flint = getRosterOpponent('flint-v1')!;
  const initial = Array(26).fill(0);
  const options = [
    { board: initial, equity: 0.1 },
    { board: [1, ...initial.slice(1)], equity: 0.02 },
  ];
  // Use a high draw to exercise the lower-equity move in the loose band.
  expect(chooseProfileBoard(initial, options, flint.weights, 0, 0.99, 1)).toBe(
    options[1].board,
  );
  expect(chooseProfileBoard(initial, options, flint.weights, 1, 0.99, 1)).toBe(
    options[0].board,
  );
  expect(flint.weights).toEqual(pilotProfiles[0].weights);
});

test('gives every fictional opponent their own title, biography and spoken line', () => {
  for (const field of ['title', 'bio', 'quote'] as const) {
    const values = roster.map(opponent => opponent.profile?.[field]);
    expect(values.every(value => value && value.trim() === value)).toBe(true);
    expect(new Set(values).size).toBe(100);
  }
});

test('gives each opponent a plain-language scouting title, tendency and counterplay tip', () => {
  expect(new Set(roster.map(({ description }) => description)).size).toBe(100);
  for (const field of ['title', 'counterplay'] as const) {
    const texts = roster.map(opponent => opponent.scouting?.[field]);
    expect(texts.every(text => Boolean(text?.trim()))).toBe(true);
    expect(new Set(texts).size).toBe(100);
  }

  const anchors = getRosterOpponent('sedge-shore-v1')!.scouting;
  expect(anchors.traits).toContain('anchors');
  expect(getRosterOpponent('amber-wick-v1')!.scouting.traits).toContain('home');
  expect(getRosterOpponent('ridge-cormorant-v1')!.scouting.traits).toContain(
    'escape',
  );
  expect(getRosterOpponent('flint-v1')!.scouting.traits).toContain('hitting');
  expect(
    roster.every(
      ({ description }) =>
        !/fewer blots in contact|preserves more deep anchors/i.test(
          description,
        ),
    ),
  ).toBe(true);
});
