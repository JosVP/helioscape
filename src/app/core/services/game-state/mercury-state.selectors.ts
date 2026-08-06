import type {
  MercuryMinerState,
  MercurySlotStatus,
  PlacedBuilding,
  ResourceStore,
} from '@app/core/models';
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

export function computeMercuryResourceRates(
  buildings: readonly PlacedBuilding[],
  miners: MercuryMinerState,
  upgradeMultipliers: Readonly<Record<string, number>>,
  data: DataService,
): ResourceStore {
  const rates: ResourceStore = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };
  const extractionMultiplier = (upgradeMultipliers['mining_rate_multiplier'] ?? 1)
    * (upgradeMultipliers['refinery_yield_multiplier'] ?? 1);
  const slots = data.getMercuryMapData()?.slots ?? [];

  for (const placed of buildings) {
    if (placed.status !== 'operational') continue;
    const definition = data.getMercuryBuilding(placed.buildingId);
    if (!definition) continue;
    const slot = slots.find((candidate) =>
      candidate.col === placed.col && candidate.row === placed.row);
    const assignedMiners = slot ? miners.assignments[slot.id] ?? 0 : 0;
    const isMinerOperation = (definition.minerCapacity ?? 0) > 0;
    const outputMultiplier = isMinerOperation ? assignedMiners * extractionMultiplier : 1;
    const miningLocation = isMinerOperation && slot
      ? data.getMercuryMiningLocation(slot.id)
      : undefined;

    for (const effect of definition.effects) {
      if (effect.type !== 'resource_rate' || !isResourceKey(effect.resourceId)) continue;
      const outputRate = (effect.rate ?? 0) * outputMultiplier;
      if (miningLocation) {
        addOreRatioOutput(rates, miningLocation.oreRatios, outputRate);
      } else {
        rates[effect.resourceId] += outputRate;
      }
    }
  }
  return rates;
}

function addOreRatioOutput(rates: ResourceStore, oreRatios: ResourceStore, outputRate: number): void {
  rates.commonOre += outputRate * oreRatios.commonOre;
  rates.rareMetals += outputRate * oreRatios.rareMetals;
  rates.polarVolatiles += outputRate * oreRatios.polarVolatiles;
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

function isResourceKey(value: string | undefined): value is keyof ResourceStore {
  return value === 'commonOre' || value === 'rareMetals' || value === 'polarVolatiles';
}
