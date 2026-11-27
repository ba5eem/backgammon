import NativeEngine from '../../specs/NativeBackgammonEngine';

type Position = {
  board: number[];
  cubeValue: number;
  cubeOwner: number;
  away1: number;
  away2: number;
  isCrawford: boolean;
};

export type AnalysisRequest = Position &
  ({ kind: 'checker'; die1: number; die2: number } | { kind: 'cube' }) & {
    id: string;
    ply: 1 | 2;
  };

type AnalysisResult = { id: string; elapsedMs: number } & (
  | {
      kind: 'checker';
      analysis: { moves: { board: number[]; equity: number }[] };
    }
  | {
      kind: 'cube';
      analysis: {
        optimal_action: string;
        optimal_equity: number;
        should_double: boolean;
        should_take: boolean;
        equity_nd?: number;
        equity_dt?: number;
        equity_dp?: number;
      };
    }
);

export async function analyze(
  request: AnalysisRequest,
): Promise<AnalysisResult> {
  if (!NativeEngine) {
    throw new Error('The iOS engine module is unavailable.');
  }
  const result: AnalysisResult = JSON.parse(
    await NativeEngine.analyze(JSON.stringify(request)),
  );
  if (
    result?.id !== request.id ||
    result?.kind !== request.kind ||
    !Number.isFinite(result.elapsedMs) ||
    result.elapsedMs < 0
  ) {
    throw new Error('The engine returned a mismatched or invalid result.');
  }
  return result;
}
