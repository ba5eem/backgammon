// These labels name the existing policy settings. Their calibrated rating groups stay separate.
export const strengthBands = [
  { strength: 0, name: 'First Steps', species: 'human', speciesLabel: 'Human' },
  {
    strength: 0.28,
    name: 'Developing',
    species: 'amphibian',
    speciesLabel: 'Amphibian',
  },
  {
    strength: 0.55,
    name: 'Club',
    species: 'insectoid',
    speciesLabel: 'Insectoid',
  },
  { strength: 0.78, name: 'Advanced', species: 'avian', speciesLabel: 'Avian' },
  {
    strength: 1,
    name: 'Expert',
    species: 'stone',
    speciesLabel: 'Stone being',
  },
] as const;

export type OpponentSpecies = (typeof strengthBands)[number]['species'];

export type PresetStrength = (typeof strengthBands)[number]['strength'];

export function strengthBand(strength: number) {
  return strengthBands.find(band => band.strength === strength);
}
