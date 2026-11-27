export type StyleWeights = readonly [number, number, number, number, number];
type RankedBoard = { board: number[]; equity: number };

// In Sage coordinates: positive checkers move from point 24 toward point 1.
export function styleFeatures(
  before: readonly number[],
  after: readonly number[],
): StyleWeights {
  let foremostOpponent = 25;
  let farthestPlayer = 0;
  let blotChange = 0;
  let homeChange = 0;
  let escapeChange = 0;
  let anchorChange = 0;
  for (let point = 1; point <= 24; point += 1) {
    const old = before[point];
    const next = after[point];
    if (old < 0) foremostOpponent = Math.min(foremostOpponent, point);
    if (old > 0) farthestPlayer = point;
    blotChange += Number(old === 1) - Number(next === 1);
    if (point <= 6) homeChange += Number(next >= 2) - Number(old >= 2);
    if (point >= 19) {
      escapeChange += Math.max(old, 0) - Math.max(next, 0);
      anchorChange += Number(next >= 2) - Number(old >= 2);
    }
  }
  const contact =
    before[0] > 0 || before[25] > 0 || farthestPlayer > foremostOpponent;
  return [
    after[0] - before[0],
    contact ? blotChange : 0,
    homeChange,
    escapeChange,
    anchorChange,
  ];
}

export function chooseProfileBoard(
  position: readonly number[],
  candidates: readonly RankedBoard[],
  weights: StyleWeights,
  strength: number,
  draw: number,
  equityWeight = 9,
): number[] | undefined {
  if (candidates.length === 0) return undefined;
  const best = Math.max(...candidates.map(candidate => candidate.equity));
  const maxLoss = 0.17 - 0.135 * strength;
  const beta = equityWeight * (0.6 + 0.8 * strength);
  const eligible = candidates.filter(
    candidate => best - candidate.equity <= maxLoss + 1e-9,
  );
  const logits = eligible.map(
    candidate =>
      beta * (candidate.equity - best) +
      styleFeatures(position, candidate.board).reduce(
        (sum, value, i) => sum + value * weights[i],
        0,
      ),
  );
  const peak = Math.max(...logits);
  const probabilities = logits.map(value => Math.exp(value - peak));
  let threshold = draw * probabilities.reduce((sum, value) => sum + value, 0);
  for (const [i, probability] of probabilities.entries()) {
    threshold -= probability;
    if (threshold < 0) return eligible[i].board;
  }
  return eligible.at(-1)?.board;
}

export const pilotStrength = 0.55;

export function turnDraw(matchId: string, game: number, turn: number): number {
  // Stable across resume. This hash is separate from the dice source.
  const range = 4294967296;
  let state = 2166136261;
  for (const char of `${matchId}:${game}:${turn}`) {
    state = (state * 31 + char.charCodeAt(0)) % range;
  }
  state = (state * 1664525 + 1013904223) % range;
  return ((state * 1664525 + 1013904223) % range) / range;
}
