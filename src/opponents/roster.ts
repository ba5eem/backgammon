import fitted from './roster-data.json';
import personalities from './personality-data.json';
import { type StyleWeights } from './policy';

type FictionalProfile = {
  title: string;
  bio: string;
  quote: string;
  gender: 'woman' | 'man';
};
const profiles = personalities as Record<string, FictionalProfile>;

export type RosterOpponent = {
  id: string;
  name: string;
  description: string;
  weights: StyleWeights;
  personality: string;
  profile: FictionalProfile;
  avatar: string;
  strength: number;
  rating: number;
  tier: number;
};

export const tierNames: readonly string[] = fitted.tierNames;
export const roster: readonly RosterOpponent[] = fitted.opponents.map(
  opponent => ({
    ...opponent,
    profile: profiles[opponent.id],
    weights: opponent.weights as unknown as StyleWeights,
  }),
);

export function getRosterOpponent(
  id: string | undefined,
): RosterOpponent | undefined {
  return roster.find(opponent => opponent.id === id);
}
