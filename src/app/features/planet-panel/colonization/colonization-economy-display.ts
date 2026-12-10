import type { PlanetEconomyReady } from '@app/core/models/colonization-economy-query.model';
import type { ColonyResource } from '@app/core/models/colonization-economy.model';

export interface ColonizationEconomyDisplayRow {
  readonly resource: ColonyResource;
  readonly need: number;
  readonly production: number;
  readonly surplus: number;
  readonly reserves: number;
  readonly capacity: number;
  readonly coverage: number | null;
  readonly storageFull: boolean;
}

/** Read-only whole-unit forecast, not annual processing, funding or a replacement for actual receipts. */
export function getColonizationEconomyDisplay(
  read: PlanetEconomyReady, capacityRatio: number,
): readonly ColonizationEconomyDisplayRow[] {
  return (['food', 'minerals', 'components'] as const).map(resource => {
    // Round only after the supplied planetary totals, never per resident or settlement.
    const need = Math.ceil(read.snapshot.annualConsumption[resource]);
    const production = Math.floor(read.snapshot.annualProduction[resource]);
    const surplus = production - need;
    const reserves = Math.floor(read.reserveStock[resource]);
    const capacity = Math.floor(need * capacityRatio);
    return { resource, need, production, surplus, reserves, capacity,
      coverage: need === 0 ? null : production / need,
      storageFull: reserves >= capacity && surplus > 0 };
  });
}