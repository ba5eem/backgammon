import type { AnalysisRequest, AnalysisResult, EngineInfo } from './engine-contract';

type NativeModule = {
  HEAP32: Int32Array;
  _malloc(size: number): number;
  _free(pointer: number): void;
  _sage_web_create(): number;
  _sage_web_analyze(
    engine: number, board: number, kind: number, die1: number, die2: number,
    ply: number, cubeValue: number, cubeOwner: number,
    away1: number, away2: number, isCrawford: number, budgetMs: number,
  ): number;
  _bgsage_mobile_free(pointer: number): void;
  _bgsage_mobile_last_error(): number;
  _bgsage_mobile_destroy(engine: number): void;
  UTF8ToString(pointer: number): string;
};

type ModuleFactory = (options: Record<string, unknown>) => Promise<NativeModule>;
type ModuleLoader = () => Promise<{ default: ModuleFactory }>;

function integer(value: unknown): value is number {
  return (
    typeof value === 'number' && Number.isInteger(value) &&
    value >= -2147483648 && value <= 2147483647
  );
}

function validRequest(request: AnalysisRequest): boolean {
  if (
    !request || typeof request.id !== 'string' || request.id.length === 0 ||
    (request.kind !== 'checker' && request.kind !== 'cube') ||
    (request.ply !== 1 && request.ply !== 2) ||
    typeof request.isCrawford !== 'boolean' ||
    !Array.isArray(request.board) || request.board.length !== 26 ||
    !Array.from(request.board).every(integer) ||
    ![request.cubeValue, request.cubeOwner, request.away1, request.away2].every(integer)
  ) {
    return false;
  }
  return request.kind === 'cube' || [request.die1, request.die2].every(
    die => integer(die) && die >= 1 && die <= 6,
  );
}

export async function initializeEngine(load: ModuleLoader, options = {}) {
  const started = performance.now();
  const { default: factory } = await load();
  const native = await factory(options);
  function message(fallback: string) {
    const pointer = native._bgsage_mobile_last_error();
    return (pointer && native.UTF8ToString(pointer)) || fallback;
  }
  const engine = native._sage_web_create();
  if (!engine) throw new Error(message('Open Sage could not load its bundled models.'));
  const info: EngineInfo = {
    engine: 'Open Sage', release: '2.1.20261122', runtime: 'WebAssembly worker',
    initializationMs: performance.now() - started,
  };
  let active = true;

  function analyze(request: AnalysisRequest): AnalysisResult {
    if (!active) throw new Error('Open Sage has been closed.');
    if (!validRequest(request)) throw new Error('Invalid Open Sage analysis request.');

    const board = native._malloc(26 * Int32Array.BYTES_PER_ELEMENT);
    if (!board) throw new Error('Open Sage could not allocate the board.');
    const begin = performance.now();
    const checker = request.kind === 'checker';
    try {
      native.HEAP32.set(request.board, board / Int32Array.BYTES_PER_ELEMENT);
      const result = native._sage_web_analyze(
        engine, board, checker ? 0 : 1,
        checker ? request.die1 : 0, checker ? request.die2 : 0,
        request.ply, request.cubeValue, request.cubeOwner,
        request.away1, request.away2, Number(request.isCrawford), 1000,
      );
      if (!result) throw new Error(message('Open Sage could not analyze the position.'));
      try {
        return {
          id: request.id,
          kind: request.kind,
          analysis: JSON.parse(native.UTF8ToString(result)),
          elapsedMs: performance.now() - begin,
        };
      } finally {
        native._bgsage_mobile_free(result);
      }
    } finally {
      native._free(board);
    }
  }

  function close() {
    if (active) native._bgsage_mobile_destroy(engine);
    active = false;
  }

  return { analyze, info, close };
}
