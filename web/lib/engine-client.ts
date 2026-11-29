'use client';

import type {
  AnalysisRequest, AnalysisResult, EngineInfo, WorkerRequest, WorkerResponse,
} from '../workers/engine-contract';

export type { AnalysisRequest, AnalysisResult, EngineInfo };

type Reply = AnalysisResult | EngineInfo;
type Waiting = {
  resolve: (reply: Reply) => void;
  reject: (error: Error) => void;
  timeout: ReturnType<typeof setTimeout>;
};

let worker: Worker | undefined;
let lastToken = 0;
const waiting = new Map<number, Waiting>();

function stop(current: Worker, error: Error) {
  if (worker !== current) return;
  worker = undefined;
  current.terminate();
  for (const pending of waiting.values()) {
    clearTimeout(pending.timeout);
    pending.reject(error);
  }
  waiting.clear();
}

function getWorker() {
  if (worker) return worker;
  if (typeof Worker === 'undefined' || typeof WebAssembly === 'undefined') {
    throw new Error('This browser cannot run the local Open Sage engine.');
  }
  const current = new Worker(new URL('../workers/engine.worker.ts', import.meta.url), {
    type: 'module',
    name: 'open-sage',
  });
  current.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
    const pending = waiting.get(data.token);
    if (!pending) return;
    clearTimeout(pending.timeout);
    waiting.delete(data.token);
    if ('error' in data) pending.reject(new Error(data.error));
    else pending.resolve(data.value);
  };
  current.onerror = () => stop(current, new Error('The Open Sage worker stopped unexpectedly.'));
  worker = current;
  return current;
}

async function request(analysis?: AnalysisRequest) {
  const current = getWorker();
  const message: WorkerRequest = {
    token: ++lastToken,
    moduleUrl: new URL('/engine/open-sage.mjs', window.location.href).href,
    analysis,
  };
  return new Promise<Reply>((resolve, reject) => {
    const timeout = setTimeout(
      () => stop(current, new Error('The local Open Sage engine did not respond in time.')),
      25_000,
    );
    waiting.set(message.token, { resolve, reject, timeout });
    try {
      current.postMessage(message);
    } catch (error) {
      stop(current, error instanceof Error ? error : new Error('Could not reach Open Sage.'));
    }
  });
}

export async function analyze(input: AnalysisRequest): Promise<AnalysisResult> {
  const result = await request(input);
  if (!('id' in result) || result.id !== input.id || result.kind !== input.kind) {
    throw new Error('The Open Sage worker returned an unexpected result.');
  }
  return result;
}

export async function getEngineInfo(): Promise<EngineInfo> {
  const result = await request();
  if (!('initializationMs' in result)) throw new Error('Open Sage worker initialization failed.');
  return result;
}

// Webpack replaces only the native TurboModule with this transport. The shared
// game, training and review logic therefore receive the standard engine envelope.
const bridge = {
  async analyze(requestJSON: string): Promise<string> {
    return JSON.stringify(await analyze(JSON.parse(requestJSON)));
  },
};

export default bridge;
