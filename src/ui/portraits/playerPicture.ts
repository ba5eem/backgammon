export const playerEmblems = {
  Default: { symbol: '●', background: '#315D56', ink: '#E2F5EA' },
  Comet: { symbol: '✦', background: '#513F75', ink: '#F3E8FF' },
  Orbit: { symbol: '◎', background: '#234C70', ink: '#D9EEFF' },
  Beacon: { symbol: '◆', background: '#763F3D', ink: '#FFE9DD' },
  Dice: { symbol: '⚄', background: '#805735', ink: '#FFF4DA' },
  Compass: { symbol: '▲', background: '#3F5535', ink: '#E7F3CD' },
} as const;

export type PlayerPicture =
  | { kind: 'emblem'; name: keyof typeof playerEmblems }
  | { kind: 'photo'; jpeg: string };

export function isProfilePhoto(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= 32_000 &&
    value.length % 4 === 0 &&
    /^\/9j\/[\dA-Za-z+/]*={0,2}$/.test(value)
  );
}
