import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkerRows, engineFixtures, percentile } from '../lib/engine-lab';
import { initializeEngine } from '../workers/engine-runtime';

const engineUrl = new URL('../public/engine/open-sage.mjs', import.meta.url);
const loadEngine = () => initializeEngine(() => import(engineUrl.href), {
  locateFile: (file: string) => fileURLToPath(new URL(file, engineUrl)),
});

test('the pinned WASM engine runs every bundled fixture at both depths', async t => {
  const engine = await loadEngine();
  t.after(() => engine.close());
  assert.equal(engine.info.engine, 'Open Sage');
  assert.equal(engine.info.release, '2.1.20261122');
  assert.equal(engine.info.runtime, 'WebAssembly worker');
  assert.ok(engine.info.initializationMs > 0);
  for (const { name, request } of engineFixtures) {
    for (const ply of [1, 2] as const) {
      const result = engine.analyze({ ...request, ply });
      assert.equal(result.id, request.id, name);
      assert.ok(Number.isFinite(result.elapsedMs), name);
      if (result.kind === 'checker' && request.kind === 'checker') {
        const rows = checkerRows(request, result);
        assert.ok(rows.length, name);
        assert.ok(rows.every(row => row.move !== 'Position' && Number.isFinite(row.equity)), name);
        assert.ok(result.analysis.moves.every((row, index, all) => index === 0 || all[index - 1].equity >= row.equity), name);
      } else {
        assert.equal(result.kind, 'cube', name);
        if (result.kind !== 'cube') continue;
        assert.ok(Number.isFinite(result.analysis.equity_nd), name);
        assert.ok(Number.isFinite(result.analysis.equity_dt), name);
        assert.ok(Number.isFinite(result.analysis.equity_dp), name);
        assert.ok(['No Double', 'Double/Take', 'Double/Pass'].includes(result.analysis.optimal_action), name);
      }
    }
  }
});

test('invalid requests are rejected and the same engine remains usable', async t => {
  const engine = await loadEngine();
  t.after(() => engine.close());
  const { request } = engineFixtures[0];
  assert.throws(() => engine.analyze({ ...request, board: [] }), /Invalid Open Sage/);
  assert.throws(() => engine.analyze({ ...request, board: Array(26).fill(0) }), /terminal board/);
  assert.equal(engine.analyze(request).kind, 'checker');
  engine.close();
  assert.throws(() => engine.analyze(request), /closed/);
});

test('local benchmark summary computes nearest-rank latency statistics', () => {
  assert.equal(percentile([9, 5, 2, 4], 0.5), 4);
  assert.equal(percentile([9, 5, 2, 4], 0.95), 9);
});
