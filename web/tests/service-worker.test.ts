import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';

function serviceWorker(options: { fail?: boolean } = {}) {
  const handlers = new Map<string, (event: Record<string, unknown>) => void>();
  const deleted: string[] = [];
  const batches: string[][] = [];
  let claimed = false;
  const cached = new Response('release shell');
  const cache = {
    async addAll(requests: { url: string }[]) {
      if (options.fail) throw Error('offline');
      batches.push(requests.map(request => request.url));
    },
    async match(url: string) { return url === '/play' ? cached : undefined; },
  };
  const files = ['/play', '/_next/static/game.js', '/engine/open-sage.wasm'];
  runInNewContext(readFileSync('scripts/service-worker.js', 'utf8'), {
    RELEASE: 'new',
    ASSETS: files,
    self: {
      addEventListener: (name: string, callback: (event: Record<string, unknown>) => void) =>
        handlers.set(name, callback),
      location: { origin: 'https://example.test' },
      clients: { async claim() { claimed = true; } },
    },
    caches: {
      async open() { return cache; },
      async keys() { return ['matchroom-release-old', 'matchroom-release-new', 'another-app']; },
      async delete(name: string) { deleted.push(name); },
    },
    Request: class { constructor(public url: string) {} },
    URL,
    async fetch() { throw Error('Expected cached play navigation.'); },
  });
  const dispatch = (type: string, event: Record<string, unknown> = {}) => {
    let operation: Promise<unknown> | undefined;
    const accept = (promise: Promise<unknown>) => { operation = promise; };
    handlers.get(type)?.({ ...event, waitUntil: accept, respondWith: accept });
    return operation;
  };
  return { dispatch, deleted, batches, files, getClaimed: () => claimed };
}

test('downloads a release, waits for activation, and serves same-version play offline', async () => {
  const worker = serviceWorker();
  await worker.dispatch('install');
  assert.deepEqual([...worker.batches.flat()], worker.files);
  assert.deepEqual(worker.deleted, []);
  assert.equal(worker.getClaimed(), false);
  await worker.dispatch('activate');
  assert.equal(worker.getClaimed(), true);
  assert.deepEqual(worker.deleted, ['matchroom-release-old']);
  const response = await worker.dispatch('fetch', {
    request: { url: 'https://example.test/play?opponent=flint-v1', mode: 'navigate', method: 'GET' },
  }) as Response;
  assert.equal(await response.text(), 'release shell');
});

test('a failed download deletes only the unfinished cache', async () => {
  const worker = serviceWorker({ fail: true });
  await assert.rejects(worker.dispatch('install')!, /offline/);
  assert.deepEqual(worker.deleted, ['matchroom-release-new']);
  assert.equal(worker.getClaimed(), false);
});
