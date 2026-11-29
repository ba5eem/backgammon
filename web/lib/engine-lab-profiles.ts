import { roster } from '@core/opponents/roster';
import { strengthBands } from '@core/opponents/strengthBands';

export const labProfiles = strengthBands.flatMap(({ strength }) => {
  const opponent = roster.find(item => item.strength === strength);
  if (!opponent) return [];
  const { id, name, weights, description } = opponent;
  return [{ id, name, strength, weights, description }];
});
