/* eslint-env node, es2022 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { performance } = require('node:perf_hooks');
const { gzipSync } = require('node:zlib');
const ts = require('typescript');

const root = path.resolve(__dirname, '../..');
const source = path.join(root, 'src/ui/portraits');
const roster = require(path.join(root, 'src/opponents/roster-data.json'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'matchroom-portrait-sheet-'));
const output = path.resolve(
  process.argv[2] ||
    path.join(root, 'docs/evidence/portraits/contact-sheet.svg'),
);

function escapeXml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function rect({
  x,
  y,
  width,
  height,
  fill,
  radius,
  angle,
  stroke,
  strokeWidth,
}) {
  const inset = strokeWidth ? strokeWidth / 2 : 0;
  const rotation = angle
    ? ` transform="rotate(${angle} ${x + width / 2} ${y + height / 2})"`
    : '';
  const border = stroke
    ? ` stroke="${stroke}" stroke-width="${strokeWidth}"`
    : '';
  const corner = Math.max(0, (radius || 0) - inset);
  return `<rect x="${x + inset}" y="${y + inset}" width="${
    width - 2 * inset
  }" height="${
    height - 2 * inset
  }" rx="${corner}" fill="${fill}"${rotation}${border}/>`;
}

try {
  const modules = ['OpponentAvatar.tsx', 'portrait.ts'];
  const emitted = modules.map(
    file =>
      ts.transpileModule(fs.readFileSync(path.join(source, file), 'utf8'), {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
          jsx: ts.JsxEmit.ReactJSX,
        },
      }).outputText,
  );
  const identityPath = path.join(source, 'portrait-identities-v1.json');
  fs.writeFileSync(path.join(tmp, 'portrait.cjs'), emitted[1]);
  fs.copyFileSync(identityPath, path.join(tmp, path.basename(identityPath)));
  const { portraitFor } = require(path.join(tmp, 'portrait.cjs'));

  const columns = 10;
  const width = 1240;
  const height = 1240;
  const groups = roster.opponents.map(({ id, name }, index) => {
    const x = 16 + (index % columns) * 122;
    const y = 80 + Math.floor(index / columns) * 116;
    const { background, shapes } = portraitFor(id);
    const portrait =
      rect({ x: 0, y: 0, width: 100, height: 100, fill: background }) +
      shapes.map(rect).join('');
    return `<g transform="translate(${x},${y})"><g transform="scale(.7)" clip-path="url(#rounded)">${portrait}</g><g transform="translate(77,38) scale(.32)" clip-path="url(#rounded)">${portrait}</g><text y="90" fill="#E5E7EB" font-size="12">${escapeXml(
      name,
    )}</text></g>`;
  });
  fs.writeFileSync(
    output,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc"><title id="title">Matchroom opponent portraits</title><desc id="desc">All 100 fictional opponents at 70 and 32 pixels.</desc><defs><clipPath id="rounded"><rect width="100" height="100" rx="24"/></clipPath></defs><rect width="${width}" height="${height}" fill="#111A1E"/><g font-family="Helvetica, Arial, sans-serif"><text x="16" y="36" fill="#F6F2EA" font-size="26" font-weight="700">Matchroom opponents</text><text x="16" y="60" fill="#AABBBC" font-size="13">100 fictional players · portrait study at 70 and 32 points</text>${groups.join(
      '',
    )}</g></svg>\n`,
  );
  const packed = Buffer.from(
    [...emitted, JSON.stringify(require(identityPath))].join('\n'),
  );
  const samples = Array.from({ length: 100 }, () => {
    const start = performance.now();
    roster.opponents.forEach(({ id }) => portraitFor(id));
    return performance.now() - start;
  }).sort((a, b) => a - b);
  process.stdout.write(
    `Wrote ${output}\n${roster.opponents.length} portraits\n${
      packed.byteLength
    } bytes transpiled JS and minified descriptor JSON\n${
      gzipSync(packed).byteLength
    } bytes gzip-compressed\nmacOS Node geometry only: p50 ${samples[50].toFixed(
      3,
    )} ms, p95 ${samples[95].toFixed(3)} ms per 100 portraits\n`,
  );
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
