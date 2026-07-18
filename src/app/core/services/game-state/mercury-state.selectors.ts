import type { MercurySlotStatus, PlacedBuilding, ResourceStore } from '@app/core/models';
import type { DataService } from '../data.service';
import { unlockAdjacentSlots } from './mercury-state.reducer';

export function computeMercuryLocalPower(
  buildings: readonly PlacedBuilding[],
  data: DataService,
): { producedGw: number; consumedGw: number } {
  let producedGw = 0;
  let consumedGw = 0;
  for (const placed of buildings) {
    if (placed.status !== 'operational') continue;
    const def = data.getMercuryBuilding(placed.buildingId);
    if (!def) continue;
    if (def.energyDrawGw < 0) {
      producedGw += Math.abs(def.energyDrawGw);
    } else {
      consumedGw += def.energyDrawGw;
    }
  }
  return { producedGw, consumedGw };
}

export function unlockSlotsAdjacentToBuilding(
  states: Record<string, MercurySlotStatus>,
  building: PlacedBuilding,
  data: DataService,
): Record<string, MercurySlotStatus> {
  const slot = data.getMercuryMapData()?.slots.find((candidate) =>
    candidate.col === building.col && candidate.row === building.row);
  return slot ? unlockAdjacentSlots(states, slot.adjacentTo) : states;
}

export function subtractResourceReservations(resources: ResourceStore, reservations: ResourceStore): ResourceStore {
  return {
    commonOre: Math.max(0, resources.commonOre - reservations.commonOre),
    rareMetals: Math.max(0, resources.rareMetals - reservations.rareMetals),
    polarVolatiles: Math.max(0, resources.polarVolatiles - reservations.polarVolatiles),
  };
}

export function buildMercuryUpgradeMultipliers(
  purchasedUpgradeIds: readonly string[],
  data: DataService,
): Record<string, number> {
  const multipliers: Record<string, number> = {
    mining_rate_multiplier: 1,
    refinery_yield_multiplier: 1,
    dyson_multiplier: 1,
  };
  for (const upgrade of data.getAllMercuryUpgrades()) {
    if (purchasedUpgradeIds.includes(upgrade.id)) multipliers[upgrade.effectType] *= upgrade.effectValue;
  }
  return multipliers;
}
