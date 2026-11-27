export type Die = 1 | 2 | 3 | 4 | 5 | 6;
export type Roll = readonly [Die, Die];

export function rollDice(random = Math.random): Roll {
  return [1 + Math.floor(random() * 6), 1 + Math.floor(random() * 6)] as Roll;
}

export function diceForTurn([first, second]: Roll): Die[] {
  return first === second ? [first, first, first, first] : [first, second];
}
