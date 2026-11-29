import fixtures from '../../src/engine/fixtures.json';
import { legalTurns, type Board } from '../../src/game/rules';
import { chooseProfileBoard, turnDraw } from '../../src/opponents/policy';
import { profileEquityWeight } from '../../src/opponents/profiles';
import type { RosterOpponent } from '../../src/opponents/roster';
import type { AnalysisRequest, AnalysisResult } from './engine-client';

export const engineFixtures = fixtures.map(({ name, request }, index) => ({
  name,
  request: { ...request, id: `lab-${index}`, ply: 1 } as AnalysisRequest,
}));

export function percentile(samples: readonly number[], ratio: number) {
  if (!samples.length) throw new Error('Expected at least one benchmark sample.');
  return [...samples].sort((a, b) => a - b)[Math.max(0, Math.ceil(samples.length * ratio) - 1)];
}

export function labBoard(position: readonly number[]): Board {
  const points = position.slice(1, 25);
  const bar = { player: position[25], opponent: position[0] };
  const [player, opponent] = points.reduce(
    ([own, other], point) => [own - Math.max(0, point), other + Math.min(0, point)],
    [15 - bar.player, 15 - bar.opponent],
  );
  return { points, bar, off: { player, opponent } };
}

export type LabOpponent = Pick<RosterOpponent, 'id' | 'name' | 'strength' | 'weights' | 'description'>;

export function checkerRows(
  request: Extract<AnalysisRequest, { kind: 'checker' }>,
  result: Extract<AnalysisResult, { kind: 'checker' }>,
  opponent?: LabOpponent,
) {
  const board = labBoard(request.board);
  const dice = [request.die1, request.die2] as Parameters<typeof legalTurns>[2];
  const legal = new Map<string, string>();
  for (const move of legalTurns(board, 'player', dice)) {
    const key = [move.board.bar.opponent, ...move.board.points, move.board.bar.player].join(',');
    if (!legal.has(key)) {
      legal.set(key, move.steps.map(({ from, to }) => `${from}/${to}`).join(' ') || 'Pass');
    }
  }
  const ranked = result.analysis.moves.filter(candidate => Number.isFinite(candidate.equity) && legal.has(candidate.board.join(',')));
  const chosen = opponent
    ? chooseProfileBoard(request.board, ranked, opponent.weights, opponent.strength, turnDraw('matchroom-lab', 1, 0), profileEquityWeight)
    : ranked[0]?.board;
  const selected = chosen?.join(',');
  const rows = ranked.map(({ board: candidate, equity }) => {
    const key = candidate.join(',');
    return { key, equity, move: legal.get(key) ?? 'Position', selected: key === selected };
  });
  const chosenRow = rows.find(row => row.selected);
  const top = rows.slice(0, 5);
  return chosenRow && !top.includes(chosenRow) ? [...top, chosenRow] : top;
}
