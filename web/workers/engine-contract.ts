import type { AnalysisRequest, analyze } from '../../src/engine/EngineClient';

export type { AnalysisRequest };
export type AnalysisResult = Awaited<ReturnType<typeof analyze>>;
export type EngineInfo = {
  engine: 'Open Sage';
  release: '2.1.20261122';
  runtime: 'WebAssembly worker';
  initializationMs: number;
};

export type WorkerRequest = {
  token: number;
  moduleUrl: string;
  analysis?: AnalysisRequest;
};

export type WorkerResponse =
  | { token: number; value: AnalysisResult | EngineInfo }
  | { token: number; error: string };
