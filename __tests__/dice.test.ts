import { rollDice } from '../src/game/dice';

test('equals the fair dice distribution on all 36 equally spaced source pairs', () => {
  const pairs = new Set<string>();
  const counter = Array(6).fill(0);
  let doubles = 0;
  for (let first = 0; first < 6; first += 1) {
    for (let second = 0; second < 6; second += 1) {
      const random = jest
        .fn()
        .mockReturnValueOnce((first + 0.5) / 6)
        .mockReturnValueOnce((second + 0.5) / 6);
      const [a, b] = rollDice(random);
      expect(random).toHaveBeenCalledTimes(2);
      pairs.add(`${a}${b}`);
      counter[a - 1] += 1;
      counter[b - 1] += 1;
      if (a === b) doubles += 1;
    }
  }
  expect(pairs.size).toBe(36);
  expect(counter).toEqual([12, 12, 12, 12, 12, 12]);
  expect(doubles).toBe(6);
});
