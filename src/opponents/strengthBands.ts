// These labels name the existing policy settings. Their calibrated rating groups stay separate.
export const strengthBands = [
  { strength: 0, name: 'First Steps' },
  { strength: 0.28, name: 'Developing' },
  { strength: 0.55, name: 'Club' },
  { strength: 0.78, name: 'Advanced' },
  { strength: 1, name: 'Expert' },
] as const;

export type PresetStrength = (typeof strengthBands)[number]['strength'];

export function strengthBand(strength: number) {
  return strengthBands.find(band => band.strength === strength);
}
