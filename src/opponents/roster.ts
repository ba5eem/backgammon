import fitted from './roster-data.json';
import { type StyleWeights } from './policy';

export type RosterOpponent = {
  id: string;
  name: string;
  description: string;
  weights: StyleWeights;
  personality: string;
  avatar: string;
  strength: number;
  rating: number;
  tier: number;
};

export const tierNames: readonly string[] = fitted.tierNames;
export const roster: readonly RosterOpponent[] = fitted.opponents.map(
  opponent => ({
    ...opponent,
    weights: opponent.weights as unknown as StyleWeights,
  }),
);

export function getRosterOpponent(
  id: string | undefined,
): RosterOpponent | undefined {
  return roster.find(opponent => opponent.id === id);
}
