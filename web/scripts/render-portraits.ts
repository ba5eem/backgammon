import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { roster } from '../../src/opponents/roster';
import { portraitFor } from '../../src/ui/portraits/portrait';

async function main() {
  const requested = new Set(process.argv.slice(2));
  const selected = roster.filter(
    ({ id }) => !requested.size || requested.has(id),
  );
  if (requested.size && selected.length !== requested.size) {
    throw new Error('One or more opponent IDs are unknown.');
  }
  const output = join(process.cwd(), 'public', 'marketing', 'portraits');
  await mkdir(output, { recursive: true });
  for (const { id } of selected) {
    const { background, shapes } = portraitFor(id);
    const layers = shapes.map(shape => {
      const { x, y, width, height, radius, fill, stroke, strokeWidth, angle } =
        shape;
      const rotation = angle
        ? ` transform="rotate(${angle} ${x + width / 2} ${y + height / 2})"`
        : '';
      const border = stroke
        ? ` stroke="${stroke}" stroke-width="${strokeWidth}"`
        : '';
      return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${
        radius ?? 0
      }" fill="${fill}"${rotation}${border}/>`;
    });
    const artwork = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 100 100"><rect width="100" height="100" fill="${background}"/>${layers.join(
      '',
    )}</svg>`;
    await sharp(Buffer.from(artwork))
      .webp({ quality: 86 })
      .toFile(join(output, `${id}.webp`));
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
