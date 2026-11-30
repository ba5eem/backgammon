import { createHash } from 'node:crypto';
import { readFile, writeFile, readdir, stat, access } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { revalidationHeaders, siteHeaders } from './site-headers.mjs';

const azure = process.argv.includes('--azure');
const output = azure ? 'out' : 'public';
const staticDirectory = azure ? 'out/_next/static' : '.next/static';
const build = (await readFile('.next/BUILD_ID', 'utf8')).trim();
const chunks = await readdir(staticDirectory, { recursive: true, withFileTypes: true });
const files = chunks.filter(entry => entry.isFile() && !entry.name.endsWith('.map')).map(entry =>
  '/_next/static/' + relative(staticDirectory, join(entry.parentPath, entry.name)),
);
const engineDirectory = join(output, 'engine');
const engineFiles = (await readdir(engineDirectory, { withFileTypes: true }).catch(error => {
  if (!azure && error.code === 'ENOENT') return [];
  throw error;
})).filter(entry => entry.isFile() && /\.(?:mjs|js|wasm|data)$/.test(entry.name));
const engine = engineFiles.map(entry => `/engine/${entry.name}`);
const engineBytes = (await Promise.all(engine.map(url => stat(`${output}${url}`))))
  .reduce((total, entry) => total + entry.size, 0);
const refreshable = ['/sw.js', '/offline-manifest.json'];
const assets = [
  '/play',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch.png',
  '/icons/maskable-512.png',
  '/third-party-notices.txt',
  '/engine/NOTICE.txt',
  ...files.sort(),
  ...engine.sort(),
];
const worker = await readFile('scripts/service-worker.js', 'utf8');
const release = createHash('sha256').update(build).update(worker).update(assets.join('\n')).digest('hex').slice(0, 16);

if (azure) {
  for (const name of ['open-sage.mjs', 'open-sage.wasm', 'open-sage.data']) {
    await access(join(engineDirectory, name));
  }
  await Promise.all(assets.map(url => access(join(output, url === '/play' ? 'play.html' : url.slice(1)))));
  const pages = (await readdir(output))
    .filter(file => file.endsWith('.html') && file !== 'index.html' && file !== '404.html' && !file.startsWith('_'));
  const routes = [
    ...refreshable.map(route => ({ route, headers: revalidationHeaders })),
    // Azure treats paths with and without a trailing slash as the same route.
    ...pages.map(file => ({ route: '/' + file.slice(0, -5), rewrite: '/' + file })),
  ];
  await writeFile(join(output, 'staticwebapp.config.json'), JSON.stringify({
    routes,
    globalHeaders: siteHeaders(),
    mimeTypes: {
      '.wasm': 'application/wasm',
      '.mjs': 'text/javascript',
      '.data': 'application/octet-stream',
      '.webmanifest': 'application/manifest+json',
    },
    responseOverrides: { '404': { rewrite: '/404.html' } },
  }, null, 2) + '\n');
}
await writeFile(join(output, 'sw.js'), `const RELEASE = ${JSON.stringify(release)};\nconst ASSETS = ${JSON.stringify(assets)};\n${worker}`);
await writeFile(join(output, 'offline-manifest.json'), JSON.stringify({ release, engineBytes }));
console.log(`Offline release ${release} · ${assets.length} shell assets · ${engineBytes} engine bytes`);
