import type { PortraitShape } from './portrait';

type Creature = 'aquatic' | 'avian' | 'insectoid' | 'stone';

const creatures: Readonly<Record<string, Creature>> = {
  'cove-reed-v1': 'aquatic',
  'firth-nacre-v1': 'aquatic',
  'nimbus-lake-v1': 'aquatic',
  'reef-linden-v1': 'aquatic',
  'atlas-wren-v1': 'avian',
  'fern-plover-v1': 'avian',
  'ledge-starling-v1': 'avian',
  'orchard-plume-v1': 'avian',
  'flax-fen-v1': 'insectoid',
  'helix-wold-v1': 'insectoid',
  'moth-pumice-v1': 'insectoid',
  'pine-kepler-v1': 'insectoid',
  'cinder-fell-v1': 'stone',
  'ferro-beck-v1': 'stone',
  'granite-skiff-v1': 'stone',
  'quartz-furze-v1': 'stone',
};

export function creatureKind(id?: string): Creature | undefined {
  return id && Object.prototype.hasOwnProperty.call(creatures, id)
    ? creatures[id]
    : undefined;
}

const colors = [
  ['#4B8A87', '#235456', '#B4D7BD'],
  ['#8566A1', '#4F3C73', '#DFC4E2'],
  ['#BC7256', '#774B48', '#F6CD91'],
  ['#7A926A', '#455F50', '#E0D9A2'],
  ['#688CB3', '#354967', '#B7E1E9'],
] as const;

export function creatureFace(kind: Creature, variant: number): PortraitShape[] {
  const [color, shade, highlight] = colors[variant % colors.length];
  const eye = '#171F28';
  const shapes: PortraitShape[] = [];
  function add(
    x: number,
    y: number,
    width: number,
    height: number,
    fill: string,
    radius: number,
    angle = 0,
  ) {
    shapes.push({ x, y, width, height, fill, radius, angle });
  }

  switch (kind) {
    case 'aquatic':
      add(11, 25, 26, 38, shade, 10, -30);
      add(63, 25, 26, 38, shade, 10, 30);
      add(19, 32, 18, 30, highlight, 9, -35);
      add(63, 32, 18, 30, highlight, 9, 35);
      add(23, 22, 54, 53, color, 26);
      add(32, 46, 36, 27, highlight, 14);
      add(29, 39, 13, 9, eye, 4, -13);
      add(58, 39, 13, 9, eye, 4, 13);
      add(44, 61, 12, 3, shade, 2);
      for (const x of [25, 67]) {
        add(x, 53, 8, 2, shade, 1);
        add(x + 1, 57, 6, 2, shade, 1);
      }
      break;
    case 'avian':
      add(37, 8, 16, 29, shade, 8, -25);
      add(50, 11, 13, 24, color, 6, 32);
      add(24, 24, 52, 52, shade, 25);
      add(24, 26, 49, 38, color, 23, -9);
      add(29, 38, 42, 28, highlight, 14);
      add(31, 42, 11, 11, eye, 6);
      add(58, 42, 11, 11, eye, 6);
      add(43, 50, 16, 21, '#AC603A', 7, 17);
      add(43, 50, 16, 13, '#F4AE62', 6, -11);
      break;
    case 'insectoid':
      add(27, 12, 5, 25, shade, 3, -27);
      add(68, 12, 5, 25, shade, 3, 27);
      add(20, 9, 10, 10, highlight, 5);
      add(70, 9, 10, 10, highlight, 5);
      add(24, 26, 52, 50, shade, 18);
      add(27, 24, 46, 44, color, 21);
      add(47, 28, 6, 24, highlight, 3);
      add(24, 37, 23, 22, eye, 11, -19);
      add(53, 37, 23, 22, eye, 11, 19);
      add(29, 41, 9, 5, highlight, 3, -20);
      add(62, 41, 9, 5, highlight, 3, 20);
      add(41, 65, 18, 4, highlight, 2);
      break;
    case 'stone':
      add(24, 21, 50, 54, shade, 6, 13);
      add(23, 26, 54, 43, color, 5, -11);
      add(32, 19, 14, 16, highlight, 3, -29);
      add(54, 20, 20, 11, color, 4, 19);
      add(28, 42, 45, 15, eye, 4, -6);
      add(35, 45, 8, 8, highlight, 3);
      add(57, 44, 8, 8, highlight, 3);
      add(40, 64, 18, 3, highlight, 2, -8);
      add(66, 58, 9, 9, shade, 2, 27);
      break;
  }
  return shapes;
}
