import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../../..', import.meta.url));
const output = path.join(root, 'web/public/marketing');
const source = path.join(root, 'src/ui/portraits');
const images = path.join(root, 'docs/evidence/release');

async function exportArt() {
  fs.mkdirSync(path.join(output, 'portraits'), { recursive: true });
  const directory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'matchroom-web-portraits-'),
  );
  try {
    const code = ts.transpileModule(
      fs.readFileSync(path.join(source, 'portrait.ts'), 'utf8'),
      {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
        },
      },
    ).outputText;
    fs.writeFileSync(path.join(directory, 'portrait.cjs'), code);
    fs.copyFileSync(
      path.join(source, 'portrait-identities-v1.json'),
      path.join(directory, 'portrait-identities-v1.json'),
    );
    const {
      default: { portraitFor },
    } = await import(pathToFileURL(path.join(directory, 'portrait.cjs')).href);
    const { opponents } = JSON.parse(
      fs.readFileSync(
        path.join(root, 'src/opponents/roster-data.json'),
        'utf8',
      ),
    );
    await Promise.all(
      opponents.map(({ id }) => {
        const { background, shapes } = portraitFor(id);
        const artwork = shapes
          .map(
            ({
              x,
              y,
              width,
              height,
              fill,
              radius,
              angle,
              stroke,
              strokeWidth,
            }) => {
              const inset = (strokeWidth || 0) / 2;
              const transform = angle
                ? ` transform="rotate(${angle} ${x + width / 2} ${
                    y + height / 2
                  })"`
                : '';
              const border = stroke
                ? ` stroke="${stroke}" stroke-width="${strokeWidth}"`
                : '';
              return `<rect x="${x + inset}" y="${y + inset}" width="${
                width - 2 * inset
              }" height="${height - 2 * inset}" rx="${Math.max(
                0,
                (radius || 0) - inset,
              )}" fill="${fill}"${transform}${border}/>`;
            },
          )
          .join('');
        const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="180" height="180"><rect width="100" height="100" fill="${background}"/>${artwork}</svg>`;
        return sharp(Buffer.from(xml))
          .webp({ quality: 90 })
          .toFile(path.join(output, 'portraits', `${id}.webp`));
      }),
    );
    const captures = {
      'matchroom-board': path.join(images, 'iphone-17e-game-chrome-dark.png'),
      'matchroom-ivory': path.join(
        images,
        'iphone-18-pro-max-game-ivory-light.png',
      ),
      'matchroom-career': path.join(images, 'iphone-17e-career-light.png'),
      'matchroom-review': path.join(
        images,
        'iphone-18-pro-max-rated-review.png',
      ),
      'matchroom-training': path.join(images, 'iphone-18-pro-max-training.png'),
    };
    if (process.argv[2])
      captures['matchroom-board'] = path.resolve(process.argv[2]);
    await Promise.all(
      Object.entries(captures).flatMap(([name, file]) =>
        [320, 720].map(width =>
          sharp(file)
            .resize({ width, withoutEnlargement: true })
            .webp({ quality: 88 })
            .toFile(path.join(output, `${name}${width === 320 ? '-320' : ''}.webp`)),
        ),
      ),
    );
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

exportArt().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
