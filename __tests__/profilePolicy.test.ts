import { pilotProfiles } from '../src/opponents/profiles';

import {
  chooseProfileBoard,
  styleFeatures,
  turnDraw,
} from '../src/opponents/policy';

const before = [0, -2, ...Array(23).fill(0), 0];
const safe = [...before];
safe[6] = 2;
const hit = [...before];
hit[0] = 1;
hit[7] = 1;

test('extracts the same player-oriented hit, exposure, home, escape and anchor features used in fitting', () => {
  const prior = [...before];
  prior[19] = 1;
  prior[24] = 1;
  const after = [...prior];
  after[0] = 1;
  after[6] = 2;
  after[19] = 2;
  after[24] = 0;
  expect(styleFeatures(prior, after)).toEqual([1, 2, 1, 0, 1]);
});

test('profiles with equal strength favor different moves with the same draw', () => {
  const candidates = [
    { board: safe, equity: 0.2 },
    { board: hit, equity: 0.19 },
  ];
  expect(
    chooseProfileBoard(before, candidates, [5, 0, 0, 0, 0], 0.5, 0.5),
  ).toBe(hit);
  expect(
    chooseProfileBoard(before, candidates, [-5, 0, 0, 0, 0], 0.5, 0.5),
  ).toBe(safe);
});

test('strength limits equity loss independently of the style coefficients', () => {
  const weights = [8, 0, 0, 0, 0] as const;
  const candidates = [
    { board: safe, equity: 0.2 },
    { board: hit, equity: 0.13 },
  ];
  expect(chooseProfileBoard(before, candidates, weights, 0, 0.5)).toBe(hit);
  expect(chooseProfileBoard(before, candidates, weights, 1, 0.5)).toBe(safe);
  expect(weights).toEqual([8, 0, 0, 0, 0]);
});

test('replaying a saved turn uses the same choice draw without touching dice generation', () => {
  const draw = turnDraw('stored-match', 2, 3);
  expect(draw).toEqual(turnDraw('stored-match', 2, 3));
  expect(draw).not.toEqual(turnDraw('stored-match', 2, 4));
  expect(draw).toBeGreaterThanOrEqual(0);
  expect(draw).toBeLessThan(1);
});

test('the shipped pilot contains five differently fitted profiles', () => {
  expect(pilotProfiles).toHaveLength(5);
  expect(new Set(pilotProfiles.map(profile => profile.id)).size).toBe(5);
  expect(
    new Set(pilotProfiles.map(profile => profile.weights.join(','))).size,
  ).toBe(5);
  expect(
    pilotProfiles.every(
      profile =>
        profile.weights.length === 5 && profile.weights.every(Number.isFinite),
    ),
  ).toBe(true);
});
