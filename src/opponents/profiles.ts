import fitted from './profiles-data.json';
import { type StyleWeights } from './policy';

export type OpponentProfile = {
  id: string;
  name: string;
  description: string;
  weights: StyleWeights;
};

export const profileEquityWeight = fitted.equityWeight;
export const pilotProfiles = fitted.profiles.map(profile => ({
  ...profile,
  weights: profile.weights as unknown as StyleWeights,
}));

export function getProfile(
  id: string | undefined,
): OpponentProfile | undefined {
  return pilotProfiles.find(profile => profile.id === id);
}
