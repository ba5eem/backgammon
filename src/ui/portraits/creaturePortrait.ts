import type { OpponentSpecies } from '../../opponents/strengthBands';
import designs from './creature-designs.json';
import type { Portrait, PortraitShape } from './portrait';

type Head =
  | 'droplet'
  | 'basalt'
  | 'moth'
  | 'lantern'
  | 'jelly'
  | 'anemone'
  | 'gecko'
  | 'leviathan'
  | 'owl'
  | 'revenant';
type Crest =
  | 'antlers'
  | 'wings'
  | 'gills'
  | 'spires'
  | 'claws'
  | 'antenna'
  | 'tilt'
  | 'spore'
  | 'halo'
  | 'mane';
type Gaze =
  | 'split'
  | 'visor'
  | 'cluster'
  | 'stalks'
  | 'cyclops'
  | 'slits'
  | 'nocturnal'
  | 'asymmetry';
type Jaw =
  | 'beak'
  | 'tendrils'
  | 'fangs'
  | 'respirator'
  | 'pincers'
  | 'lantern'
  | 'hush'
  | 'proboscis';
type Design = readonly [Head, Crest, Gaze, Jaw];
const rosterDesigns = designs as unknown as Readonly<Record<string, Design>>;

export function creatureDesign(id?: string): Design | undefined {
  return id && Object.prototype.hasOwnProperty.call(rosterDesigns, id)
    ? rosterDesigns[id]
    : undefined;
}

const palettes = [
  ['#173838', '#438B7B', '#89D6B9', '#E0D68D'],
  ['#271F45', '#774FA1', '#BF8DDB', '#EFBDDA'],
  ['#382735', '#AB514E', '#F78869', '#FFE58F'],
  ['#2A3947', '#416C93', '#87BBDD', '#B8ECEB'],
  ['#272E3A', '#657489', '#A7AFB7', '#ECC2A4'],
  ['#102B34', '#368088', '#77D7D2', '#FFA87A'],
  ['#283E2E', '#607F41', '#B5CA6B', '#F5E384'],
  ['#492D32', '#AD7054', '#E5B06C', '#FAE6B4'],
  ['#241C3B', '#575AB0', '#9D9CEA', '#F1B483'],
  ['#432B47', '#97566D', '#DA879B', '#F9CCAD'],
  ['#292B2C', '#65665B', '#AAA896', '#E4DAC0'],
  ['#29252A', '#685A5B', '#A18983', '#EFCB91'],
  ['#252D32', '#505A5E', '#8B9DA0', '#CBE1D7'],
] as const;

type CreatureSpecies = Exclude<OpponentSpecies, 'human'>;

const speciesPalettes: Record<CreatureSpecies, readonly number[]> = {
  amphibian: [0, 3, 5, 6],
  insectoid: [2, 6, 7, 9],
  avian: [1, 3, 8, 9],
  stone: [4, 10, 11, 12],
};

const proportions: Record<
  Head,
  readonly [number, number, number, number, number]
> = {
  droplet: [0.86, 1.12, 3, 1, -6],
  basalt: [1.1, 0.93, -2, 5, 5],
  moth: [1.03, 1.06, 0, -1, 0],
  lantern: [0.89, 1.13, 0, 1, 0],
  jelly: [1.12, 0.93, 0, -3, 0],
  anemone: [1.09, 1.03, 1, 3, 6],
  gecko: [0.98, 1.04, 4, 4, -11],
  leviathan: [1.16, 0.84, 0, 10, -4],
  owl: [1, 1.14, 0, 3, 4],
  revenant: [0.9, 1, -3, 2, 13],
};

export function renderCreature(
  [head, crest, gaze, jaw]: Design,
  identity: readonly number[],
  species: CreatureSpecies,
): Portrait {
  const family = speciesPalettes[species];
  const [background, shade, skin, glow] =
    palettes[family[(identity[0] + identity[4] * 3) % family.length]];
  const ink = '#121A23';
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
  function dot(x: number, y: number, size: number, fill: string) {
    add(x, y, size, size, fill, size / 2);
  }

  // Keep the creature readable against a few large environmental shapes.
  if (head === 'lantern' || head === 'revenant') {
    dot(13, 21, 7, shade);
    dot(76, 31, 13, shade);
    dot(22, 73, 10, shade);
  } else if (head === 'jelly' || head === 'anemone' || head === 'leviathan') {
    add(-9, 87, 118, 28, shade, 13, -14);
    add(0, 75, 104, 4, shade, 2, -14);
  } else if (head === 'basalt' || head === 'gecko') {
    add(13, 20, 42, 77, shade, 7, 27);
    add(44, 34, 43, 63, shade, 6, -20);
  } else {
    dot(16, 15, 68, shade);
  }
  const creatureStart = shapes.length;

  switch (head) {
    case 'droplet':
      add(27, 73, 47, 32, skin, 18);
      break;
    case 'basalt':
      add(15, 80, 70, 24, shade, 5, -5);
      break;
    case 'moth':
      add(27, 72, 46, 33, shade, 11);
      break;
    case 'lantern':
      add(32, 77, 36, 23, glow, 14);
      break;
    case 'jelly':
      for (const x of [32, 45, 58]) add(x, 71, 9, 25, skin, 4, x - 45);
      break;
    case 'anemone':
      add(20, 76, 60, 27, shade, 18);
      break;
    case 'gecko':
      add(32, 74, 41, 35, shade, 15, -17);
      break;
    case 'leviathan':
      add(10, 78, 80, 26, shade, 15, 7);
      break;
    case 'owl':
      add(18, 78, 63, 31, shade, 22);
      break;
    case 'revenant':
      add(35, 69, 30, 34, shade, 15, -20);
      break;
  }

  switch (species) {
    case 'amphibian':
      add(12, 42, 28, 35, skin, 14, -32);
      add(60, 42, 28, 35, skin, 14, 32);
      break;
    case 'insectoid':
      add(29, 13, 4, 29, skin, 2, -24);
      add(67, 13, 4, 29, skin, 2, 24);
      dot(22, 8, 9, glow);
      dot(69, 8, 9, glow);
      break;
    case 'avian':
      add(21, 37, 23, 42, shade, 8, -28);
      add(55, 37, 23, 42, shade, 8, 28);
      break;
    case 'stone':
      add(17, 48, 23, 26, shade, 4, 19);
      add(59, 49, 23, 26, shade, 4, -14);
      break;
  }

  switch (crest) {
    case 'antlers':
      add(23, 12, 8, 40, glow, 4, -34);
      add(69, 12, 8, 40, glow, 4, 34);
      add(16, 17, 15, 7, glow, 3, 29);
      add(69, 17, 15, 7, glow, 3, -29);
      break;
    case 'wings':
      add(8, 24, 32, 55, skin, 15, -33);
      add(60, 24, 32, 55, skin, 15, 33);
      add(12, 30, 19, 41, glow, 9, -33);
      add(69, 30, 19, 41, glow, 9, 33);
      break;
    case 'gills':
      for (const y of [37, 48, 59]) {
        add(11, y, 26, 8, glow, 4, 24);
        add(63, y, 26, 8, glow, 4, -24);
      }
      break;
    case 'spires':
      add(30, 12, 12, 37, glow, 3, -24);
      add(45, 7, 12, 41, glow, 3, 5);
      add(59, 16, 11, 32, skin, 3, 23);
      break;
    case 'claws':
      add(12, 21, 24, 40, glow, 9, -17);
      add(64, 21, 24, 40, glow, 9, 17);
      add(9, 18, 13, 29, skin, 6, -30);
      add(78, 18, 13, 29, skin, 6, 30);
      break;
    case 'antenna':
      add(22, 13, 5, 31, skin, 2, -25);
      add(73, 13, 5, 31, skin, 2, 25);
      dot(14, 9, 12, glow);
      dot(74, 9, 12, glow);
      break;
    case 'tilt':
      add(56, 11, 32, 52, glow, 14, 35);
      add(67, 13, 20, 39, skin, 10, 34);
      add(10, 45, 21, 32, skin, 9, -35);
      break;
    case 'spore':
      add(19, 13, 62, 27, glow, 13, -8);
      dot(28, 21, 8, shade);
      dot(46, 17, 6, shade);
      dot(58, 20, 9, shade);
      break;
    case 'halo':
      shapes.push({
        x: 14,
        y: 13,
        width: 72,
        height: 42,
        radius: 21,
        angle: -17,
        fill: 'transparent',
        stroke: glow,
        strokeWidth: 4,
      });
      break;
    case 'mane':
      for (const [x, y, angle] of [
        [9, 31, -48],
        [19, 22, -36],
        [30, 15, -15],
        [44, 13, 0],
        [58, 15, 15],
        [69, 22, 36],
        [79, 31, 48],
      ]) {
        add(x, y, 12, 28, glow, 6, angle);
      }
      break;
  }

  switch (head) {
    case 'droplet':
      add(32, 24, 32, 52, skin, 15, 18);
      add(24, 41, 51, 37, skin, 18, -7);
      break;
    case 'basalt':
      add(22, 34, 55, 45, skin, 5, 11);
      add(30, 28, 44, 26, skin, 5, -18);
      add(25, 65, 22, 11, shade, 2, 13);
      break;
    case 'moth':
      add(24, 30, 52, 43, skin, 20);
      add(40, 59, 20, 22, skin, 9);
      break;
    case 'lantern':
      add(28, 26, 44, 58, skin, 19);
      add(33, 32, 34, 43, shade, 15);
      break;
    case 'jelly':
      add(19, 31, 62, 42, skin, 21);
      add(23, 45, 54, 30, skin, 9);
      break;
    case 'anemone':
      add(22, 34, 55, 44, skin, 22);
      for (const [x, y] of [
        [19, 46],
        [26, 34],
        [42, 29],
        [58, 33],
        [68, 44],
        [16, 58],
      ])
        dot(x, y, 15, skin);
      break;
    case 'gecko':
      add(24, 35, 41, 42, skin, 18, 16);
      add(45, 48, 34, 25, skin, 11, -17);
      dot(29, 32, 17, skin);
      dot(57, 33, 16, skin);
      break;
    case 'leviathan':
      add(18, 40, 64, 36, skin, 17, -5);
      add(32, 29, 37, 33, skin, 15);
      break;
    case 'owl':
      add(27, 32, 47, 46, skin, 17);
      add(24, 29, 26, 32, skin, 9, -20);
      add(50, 29, 26, 32, skin, 9, 20);
      break;
    case 'revenant':
      add(32, 26, 37, 51, skin, 10, 20);
      add(24, 58, 32, 21, skin, 10, -25);
      break;
  }

  if (species === 'stone') {
    for (const shape of shapes.slice(creatureStart)) {
      shape.radius = Math.min(shape.radius ?? 0, 5);
    }
  }

  // Keep a recognizable family trait even when the crest and eyes differ.
  if (species === 'amphibian') {
    for (const y of [55, 61, 67]) {
      add(20, y, 11, 2.5, shade, 1.25, 21);
      add(69, y, 11, 2.5, shade, 1.25, -21);
    }
  } else if (species === 'insectoid') {
    add(47, 28, 6, 24, glow, 3);
    add(26, 47, 16, 14, shade, 7, -22);
    add(58, 47, 16, 14, shade, 7, 22);
  } else if (species === 'stone') {
    add(32, 31, 34, 19, shade, 3, -12);
    add(28, 62, 16, 11, shade, 2, 14);
    add(57, 63, 18, 12, shade, 2, -10);
  }

  switch (gaze) {
    case 'split':
      add(30, 42, 16, 11, ink, 5, -17);
      add(54, 42, 16, 11, ink, 5, 17);
      dot(35, 44, 5, glow);
      dot(60, 44, 5, glow);
      break;
    case 'visor':
      add(26, 41, 48, 15, ink, 6, -5);
      add(31, 46, 38, 4, glow, 2, -5);
      break;
    case 'cluster':
      for (const [x, y] of [
        [32, 43],
        [45, 36],
        [58, 43],
        [45, 49],
      ]) {
        dot(x, y, 10, ink);
        dot(x + 2, y + 2, 4, glow);
      }
      break;
    case 'stalks':
      add(31, 29, 8, 24, shade, 4, -12);
      add(60, 26, 8, 27, shade, 4, 11);
      dot(25, 25, 16, skin);
      dot(58, 22, 16, skin);
      dot(29, 28, 8, ink);
      dot(62, 25, 8, ink);
      break;
    case 'cyclops':
      add(36, 36, 28, 23, ink, 11, 8);
      dot(44, 41, 13, glow);
      dot(48, 43, 6, ink);
      break;
    case 'slits':
      add(32, 34, 11, 23, ink, 5, 12);
      add(57, 34, 11, 23, ink, 5, -12);
      add(36, 39, 3, 14, glow, 2, 12);
      add(61, 39, 3, 14, glow, 2, -12);
      break;
    case 'nocturnal':
      dot(28, 34, 23, ink);
      dot(50, 34, 23, ink);
      dot(35, 41, 11, glow);
      dot(55, 41, 11, glow);
      break;
    case 'asymmetry':
      dot(29, 38, 23, ink);
      dot(34, 43, 13, glow);
      add(58, 42, 13, 7, ink, 3, -18);
      break;
  }

  if (species === 'avian') {
    const length = 15 + ((identity[6] + identity[8]) % 7);
    add(43, 56, length, 16, shade, 5, 27);
    add(41, 55, length, 10, '#F1BE77', 5, -14);
  } else
    switch (jaw) {
      case 'beak':
        add(41, 57, 20, 16, shade, 5, 28);
        add(40, 56, 19, 11, glow, 5, -18);
        break;
      case 'tendrils':
        add(33, 58, 34, 12, shade, 6);
        for (const x of [32, 42, 52, 62]) add(x, 62, 8, 20, glow, 4, x - 47);
        break;
      case 'fangs':
        add(34, 59, 32, 13, ink, 5);
        add(38, 58, 5, 10, glow, 2, -12);
        add(57, 58, 5, 10, glow, 2, 12);
        break;
      case 'respirator':
        add(33, 57, 34, 18, ink, 8);
        for (const x of [40, 47, 54]) add(x, 61, 4, 10, shade, 2);
        break;
      case 'pincers':
        add(30, 56, 13, 19, shade, 5, -30);
        add(57, 56, 13, 19, shade, 5, 30);
        add(42, 61, 16, 7, ink, 3);
        break;
      case 'lantern':
        dot(41, 58, 18, shade);
        dot(45, 62, 10, glow);
        break;
      case 'hush':
        add(38, 62, 24, 5, ink, 2, -10);
        break;
      case 'proboscis':
        add(45, 55, 11, 24, shade, 5, -11);
        add(48, 72, 16, 9, shade, 4, -20);
        dot(45, 56, 10, glow);
        break;
    }
  const [scaleX, scaleY, offsetX, offsetY, tilt] = proportions[head];
  const radians = (tilt * Math.PI) / 180;
  const cosine = Math.cos(radians);
  const sine = Math.sin(radians);
  for (const shape of shapes.slice(creatureStart)) {
    const centerX = (shape.x + shape.width / 2 - 50) * scaleX;
    const centerY = (shape.y + shape.height / 2 - 50) * scaleY;
    shape.width *= scaleX;
    shape.height *= scaleY;
    shape.x =
      50 + offsetX + centerX * cosine - centerY * sine - shape.width / 2;
    shape.y =
      50 + offsetY + centerX * sine + centerY * cosine - shape.height / 2;
    shape.angle = (shape.angle ?? 0) + tilt;
  }
  return { background, shapes };
}
