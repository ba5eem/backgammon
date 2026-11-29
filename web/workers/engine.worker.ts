import type { WorkerRequest, WorkerResponse } from './engine-contract';
import { initializeEngine } from './engine-runtime';

const scope = self as unknown as DedicatedWorkerGlobalScope;
let runtime: ReturnType<typeof initializeEngine> | undefined;

scope.onmessage = async ({ data }: MessageEvent<WorkerRequest>) => {
  const { token, moduleUrl, analysis } = data;
  try {
    const url = new URL(moduleUrl);
    if (url.origin !== scope.location.origin) {
      throw new Error('Open Sage browser assets must be served with this app.');
    }
    runtime ??= initializeEngine(
      () => import(/* webpackIgnore: true */ url.href),
      { locateFile: (name: string) => new URL(name, url).href },
    ).catch(error => {
      runtime = undefined;
      throw error;
    });
    const engine = await runtime;
    const reply: WorkerResponse = { token, value: analysis ? engine.analyze(analysis) : engine.info };
    scope.postMessage(reply);
  } catch (error) {
    const reply: WorkerResponse = {
      token,
      error: error instanceof Error ? error.message : 'Open Sage analysis failed.',
    };
    scope.postMessage(reply);
  }
};
