import { createHash } from 'node:crypto';
import { readFile, writeFile, readdir, stat } from 'node:fs/promises';

const build = (await readFile('.next/BUILD_ID', 'utf8')).trim();
const chunks = await readdir('.next/static', { recursive: true, withFileTypes: true });
const files = chunks.filter(entry => entry.isFile() && !entry.name.endsWith('.map')).map(entry =>
  '/_next/static/' + [entry.parentPath.replace(/^\.next\/static\/?/, ''), entry.name].filter(Boolean).join('/'),
);
const engineDirectory = 'public/engine';
const engineFiles = (await readdir(engineDirectory, { withFileTypes: true }).catch(error => {
  if (error.code === 'ENOENT') return [];
  throw error;
})).filter(entry => entry.isFile() && /\.(?:mjs|js|wasm|data)$/.test(entry.name));
const engine = engineFiles.map(entry => `/engine/${entry.name}`);
const engineBytes = (await Promise.all(engine.map(url => stat(`public${url}`))))
  .reduce((total, entry) => total + entry.size, 0);
const assets = ['/play', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch.png', '/icons/maskable-512.png', ...files.sort(), ...engine.sort()];
const worker = await readFile('scripts/service-worker.js', 'utf8');
const release = createHash('sha256').update(build).update(worker).update(assets.join('\n')).digest('hex').slice(0, 16);
await writeFile('public/sw.js', `const RELEASE = ${JSON.stringify(release)};\nconst ASSETS = ${JSON.stringify(assets)};\n${worker}`);
await writeFile('public/offline-manifest.json', JSON.stringify({ release, engineBytes }));
console.log(`Offline release ${release} · ${assets.length} shell assets · ${engineBytes} engine bytes`);
