import { getRosterOpponent } from '../../opponents/roster';
import { strengthBand } from '../../opponents/strengthBands';
import personalities from '../../opponents/personality-data.json';
import { creatureDesign, renderCreature } from './creaturePortrait';
import identitiesV1 from './portrait-identities-v1.json';

type ColourPair = readonly [string, string];

const backgrounds: readonly ColourPair[] = [
  ['#ABC5B8', '#91B2A3'],
  ['#CFB494', '#BC9678'],
  ['#B9ADCF', '#A08DBA'],
  ['#A7BDD6', '#8BA5C4'],
  ['#C7A2AA', '#AF818D'],
  ['#B4BC91', '#9DA975'],
  ['#9DBDCA', '#7DA9B3'],
  ['#D5BD9D', '#C5A684'],
  ['#BBAEC8', '#A394AF'],
  ['#D1AF9F', '#BC9080'],
];

const complexions: readonly ColourPair[] = [
  ['#F2C7AB', '#D18D79'],
  ['#E2A884', '#BD795F'],
  ['#CF916A', '#AD6049'],
  ['#BA7556', '#904F3C'],
  ['#A56249', '#824333'],
  ['#8E5542', '#6E382D'],
  ['#744335', '#4E2C23'],
  ['#63382F', '#47251F'],
];

const hairColours = [
  '#202025',
  '#343133',
  '#513331',
  '#623D2E',
  '#C7C1B4',
  '#814330',
  '#64534D',
  '#AA7844',
];

const clothing: readonly ColourPair[] = [
  ['#263E3D', '#D5E5D8'],
  ['#394058', '#9EA7BE'],
  ['#634038', '#DED0A9'],
  ['#523951', '#D4B8C9'],
  ['#455237', '#ADC5A8'],
  ['#263C58', '#B3BEC9'],
  ['#415157', '#BDC8B7'],
  ['#5F4634', '#E9CFAB'],
  ['#56455A', '#8997AE'],
  ['#643F42', '#E9C8B4'],
  ['#405045', '#B3C2AC'],
  ['#3F3C45', '#DEC5A8'],
];

const faces = [
  { width: 43, height: 52, radius: 18 },
  { width: 45, height: 47, radius: 15 },
  { width: 48, height: 49, radius: 21 },
  { width: 41, height: 51, radius: 17 },
  { width: 50, height: 47, radius: 16 },
];

const profiles: Readonly<Record<string, { gender: string }>> = personalities;
const womenHaircuts = [10, 7, 2, 11, 4, 12, 6, 13, 10, 9];

const identities: Readonly<Record<string, readonly number[]>> = identitiesV1;

export function portraitIdentity(id?: string): readonly number[] {
  // Save and history IDs are stable. Never derive released appearance from
  // display names, iteration order, difficulty, or gameplay random numbers.
  return id && Object.prototype.hasOwnProperty.call(identities, id)
    ? identities[id]
    : identities['open-sage'];
}

export type PortraitShape = {
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  radius?: number;
  angle?: number;
  stroke?: string;
  strokeWidth?: number;
};

export type Portrait = {
  background: string;
  shapes: readonly PortraitShape[];
};

export function opponentSpecies(id?: string) {
  const opponent = getRosterOpponent(id);
  return opponent && strengthBand(opponent.strength)?.species;
}

export function portraitFor(id?: string): Portrait {
  const species = opponentSpecies(id);
  const creature = creatureDesign(id);
  if (species && species !== 'human' && creature) {
    return renderCreature(creature, portraitIdentity(id), species);
  }

  const [
    backdrop,
    complexion,
    face,
    originalCut,
    dye,
    frames,
    facialHair,
    outfit,
    mood,
  ] = portraitIdentity(id);
  const woman =
    id &&
    Object.prototype.hasOwnProperty.call(profiles, id) &&
    profiles[id].gender === 'woman';
  const cut = woman ? womenHaircuts[originalCut] : originalCut;
  const beard = woman ? 0 : facialHair;
  const [background, accent] = backgrounds[backdrop];
  const [skin, shade] = complexions[complexion];
  const [jacket, shirt] = clothing[outfit];
  const hair = hairColours[dye];
  const ink = '#252229';
  const mouth = complexion < 4 ? '#733F39' : '#49282A';
  const { width, height, radius } = faces[face];
  const x = (100 - width) / 2;
  const right = x + width;
  const shapes: PortraitShape[] = [];
  function layer(
    left: number,
    top: number,
    w: number,
    h: number,
    fill: string,
    corner = 0,
    angle = 0,
  ) {
    shapes.push({
      x: left,
      y: top,
      width: w,
      height: h,
      fill,
      radius: corner,
      angle,
    });
  }

  // Background discs sit behind a close crop so the head reads at tabular sizes.
  layer(8, 47, 84, 76, accent, 39, -18);
  layer(18, 76, 64, 44, jacket, 20);
  layer(4, 83, 92, 52, jacket, 24);
  layer(33, 75, 34, 36, shirt, 12);
  if (outfit % 3 === 0) {
    layer(43, 79, 14, 38, jacket, 6);
  } else if (outfit % 3 === 1) {
    layer(30, 80, 13, 38, jacket, 5, -12);
    layer(57, 80, 13, 38, jacket, 5, 12);
  } else {
    layer(33, 88, 34, 21, jacket, 6);
  }
  layer(41, 63, 18, 19, shade, 7);

  // The back of the cut sits behind ears and face. The fringe is drawn last.
  if (cut === 2 || cut === 7) {
    layer(x - 6, 14, width + 12, cut === 2 ? 62 : 67, hair, 23);
  }
  if (cut === 10) layer(x - 6, 13, width + 12, 56, hair, 16);
  if (cut === 11) layer(x + 5, 7, width - 10, 24, hair, 13);
  if (cut === 12) {
    layer(42, 4, 17, 20, hair, 8, 12);
    layer(x - 1, 13, width + 2, 33, hair, 17);
  }
  if (cut === 13) layer(right - 7, 29, 12, 49, hair, 6, -14);
  if (cut === 6) layer(40, 6, 24, 21, hair, 10, 14);
  if (cut === 9) layer(right - 6, 26, 16, 54, hair, 8, -15);
  layer(x - 4, 40, 13, 19, shade, 6, -12);
  layer(right - 9, 40, 13, 19, shade, 6, 12);
  layer(x, 19, width, height, skin, radius);
  if (woman && outfit % 3 === 0) {
    layer(x - 2, 54, 4, 5, '#E4C596', 2);
    layer(right - 2, 54, 4, 5, '#E4C596', 2);
  }
  if (beard === 2) {
    layer(x + 1, 52, width - 2, height - 30, hair, radius);
    layer(x + 5, 47, width - 10, 17, skin, 7);
  } else if (beard === 3) {
    layer(39, 58, 22, 14, hair, 7);
    layer(43, 57, 14, 6, skin, 3);
  }

  const brow = dye === 4 ? '#655858' : hair;
  const eyebrowAngle = mood === 2 ? 12 : mood === 4 ? -9 : 3;
  layer(34, 39, 11, 2.4, brow, 1.2, eyebrowAngle);
  layer(55, 39, 11, 2.4, brow, 1.2, -eyebrowAngle);
  const eyeHeight = mood === 2 ? 2.2 : 4.2;
  layer(38, 45, 4.2, eyeHeight, ink, 2.1);
  layer(58, 45, 4.2, eyeHeight, ink, 2.1);
  layer(49, 48, 3, 7, shade, 1.5, 15);
  layer(49, 53, 6, 2, shade, 1);

  if (mood === 3) {
    layer(33, 51.5, 9, 1.2, shade, 0.6, 8);
    layer(58, 51.5, 9, 1.2, shade, 0.6, -8);
  }
  if (beard === 1 || beard === 2) {
    layer(40, 56, 11, 4, hair, 2, -9);
    layer(49, 56, 11, 4, hair, 2, 9);
  }
  if (mood === 0 || mood === 4) {
    layer(43, 60, 15, 4, mouth, 2, -8);
    layer(46, 60, 9, 1.4, '#F0D7C5', 0.7, -8);
  } else {
    layer(45, 61, 11, 1.8, mouth, 0.9, mood === 2 ? 3 : 0);
  }

  if (frames > 0) {
    const frame = frames === 3 ? '#654638' : '#272936';
    layer(44, 45, 12, 1.7, frame, 0.85);
    layer(x + 1, 43, 9, 1.6, frame, 0.8, -11);
    layer(right - 10, 43, 9, 1.6, frame, 0.8, 11);
    for (const left of [32, 53]) {
      shapes.push({
        x: left,
        y: 40.5,
        width: 15,
        height: frames === 2 ? 13 : 11,
        fill: 'transparent',
        radius: frames === 2 ? 6 : 3,
        stroke: frame,
        strokeWidth: 1.8,
      });
    }
  }

  switch (cut) {
    case 0:
      layer(x - 1, 12, width + 2, 24, hair, 16);
      layer(x, 24, 16, 17, hair, 7, 15);
      break;
    case 1:
      layer(x + 1, 16, width - 2, 15, hair, 10);
      layer(x + 2, 19, width - 4, 6, hair, 3);
      break;
    case 2:
      layer(x - 4, 12, width + 8, 25, hair, 15);
      layer(x - 3, 21, 23, 14, hair, 7, -28);
      break;
    case 3:
      layer(x + 2, 11, width - 3, 25, hair, 12, -12);
      layer(right - 14, 19, 15, 19, hair, 7, -12);
      break;
    case 4:
      for (const [left, top, diameter] of [
        [x - 3, 15, 17],
        [x + 6, 11, 21],
        [x + 17, 9, 21],
        [right - 23, 10, 20],
        [right - 15, 15, 18],
      ]) {
        layer(left, top, diameter, diameter, hair, diameter / 2);
      }
      break;
    case 5:
      layer(x - 1, 28, 5, 15, hair, 2, 4);
      layer(right - 4, 28, 5, 15, hair, 2, -4);
      break;
    case 6:
      layer(x - 1, 14, width + 2, 19, hair, 11);
      layer(x + 2, 24, 9, 12, hair, 4, 20);
      break;
    case 7:
      layer(x - 4, 11, width + 8, 23, hair, 14, 8);
      layer(x - 5, 19, 17, 34, hair, 8, 12);
      break;
    case 8:
      layer(x - 3, 19, width + 6, 17, hair, 8);
      for (const offset of [3, 13, 23]) {
        layer(x + offset, 14, 17, 19, hair, 8, -10);
      }
      break;
    case 9:
      layer(x - 1, 12, width + 1, 23, hair, 13, -12);
      layer(right - 22, 19, 24, 14, hair, 7, 28);
      break;
    case 10:
      layer(x - 3, 12, width + 6, 20, hair, 15);
      layer(x - 4, 20, 12, 38, hair, 6, 6);
      layer(right - 8, 20, 12, 38, hair, 6, -6);
      break;
    case 11:
      layer(x, 16, width, 20, hair, 12, -6);
      layer(x + 3, 19, 25, 14, hair, 7, -15);
      break;
    case 12:
      layer(x - 1, 13, width + 2, 15, hair, 10);
      layer(x, 20, 12, 17, hair, 6, 14);
      layer(right - 12, 20, 12, 17, hair, 6, -14);
      break;
    case 13:
      layer(x - 2, 12, width + 4, 22, hair, 11);
      layer(right - 12, 20, 14, 23, hair, 7, -12);
      layer(right + 1, 56, 7, 3, '#C5AA7D', 2, -14);
      break;
  }

  if (dye === 4 && cut !== 5) {
    layer(40, 21, 21, 2, '#E8DED1', 1, cut === 7 ? 12 : -9);
  }

  return { background, shapes };
}
