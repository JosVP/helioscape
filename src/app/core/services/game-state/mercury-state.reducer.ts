import type {
  MercuryComponentDelivery, MercuryMinerState, MercuryQueueEntry, MercurySlot, MercurySlotStatus, MercuryStartingZone,
  PlacedBuilding, PlanetBioState, ResourceStore,
} from '@app/core/models';
import { advanceMercuryWorkMonth } from '@app/core/models/mercury-work-progress';

export interface ShiftedBuildQueue {
  queue: MercuryQueueEntry[];
  shifted?: MercuryQueueEntry;
}

export function updateResources(resources: ResourceStore,
  delta: Partial<ResourceStore>): ResourceStore {
  return {
    commonOre: resources.commonOre + (delta.commonOre ?? 0),
    rareMetals: resources.rareMetals + (delta.rareMetals ?? 0),
    polarVolatiles: resources.polarVolatiles + (delta.polarVolatiles ?? 0),
  };
}

export function updateBuildingStatus(buildings: PlacedBuilding[], id: string,
  status: 'building' | 'operational', commissionedYear: number): PlacedBuilding[] {
  return buildings.map((building) => building.id === id
    ? { ...building, status, commissionedYear: status === 'operational' ? commissionedYear : undefined }
    : building);
}

export function updateBuildingProgress(buildings: PlacedBuilding[], id: string,
  progress: number): PlacedBuilding[] {
  return buildings.map((building) => building.id === id
    ? { ...building, buildProgressYears: progress } : building);
}

export function advanceBuildQueue(queue: MercuryQueueEntry[], workRate = 1): MercuryQueueEntry[] {
  if (queue.length === 0) return queue;
  const [first, ...rest] = queue;
  const nextFirst = { ...first, progressYears: advanceMercuryWorkMonth(
    first.progressYears, first.totalYears, workRate),
  ...(first.orderId ? { orderStarted: true as const } : {}) };
  const nextRest = first.orderId
    ? rest.map(entry => entry.orderId === first.orderId ? { ...entry, orderStarted: true as const } : entry)
    : rest;
  return [nextFirst, ...nextRest];
}

export function shiftBuildQueue(queue: MercuryQueueEntry[]): ShiftedBuildQueue {
  if (queue.length === 0) return { queue };
  const [shifted, ...rest] = queue;
  return { queue: rest, shifted };
}

export function addComponentDelivery(
  deliveries: MercuryComponentDelivery[], delivery: MercuryComponentDelivery,
): MercuryComponentDelivery[] {
  return deliveries.some((item) => item.id === delivery.id) ? deliveries : [...deliveries, delivery];
}

export function removeComponentDelivery(
  deliveries: MercuryComponentDelivery[], deliveryId: string,
): MercuryComponentDelivery[] {
  return deliveries.filter((delivery) => delivery.id !== deliveryId);
}

export function applyComponentToBioState(phases: Record<string, PlanetBioState>,
  planetId: string, componentId: string): Record<string, PlanetBioState> {
  const planet = phases[planetId];
  if (!planet) return phases;
  switch (componentId) {
    case 'odn': return { ...phases, [planetId]: { ...planet, odnBuilt: true } };
    case 'precipitationEngine':
      return { ...phases, [planetId]: {
        ...planet, precipitationEnginesBuilt: planet.precipitationEnginesBuilt + 1,
      } };
    case 'atmosphericCatalystShip':
      return { ...phases, [planetId]: {
        ...planet, atmosphericCatalystShipsBuilt: planet.atmosphericCatalystShipsBuilt + 1,
      } };
    case 'bioreactor':
      return { ...phases, [planetId]: {
        ...planet, bioreactorBatchesActive: planet.bioreactorBatchesActive + 1,
      } };
    default: return phases;
  }
}

export function unlockStartingZone(states: Record<string, MercurySlotStatus>,
  zone: MercuryStartingZone, slots: MercurySlot[]): Record<string, MercurySlotStatus> {
  const next = { ...states };
  for (const slotId of zone.seedSlots) next[slotId] = 'available';
  const { colMin, colMax, rowMin, rowMax } = zone.seedArea;
  for (const slot of slots) {
    if (slot.col >= colMin && slot.col <= colMax && slot.row >= rowMin && slot.row <= rowMax) {
      next[slot.id] = 'available';
    }
  }
  return next;
}

export function unlockAdjacentSlots(states: Record<string, MercurySlotStatus>,
  adjacentIds: string[]): Record<string, MercurySlotStatus> {
  if (adjacentIds.length === 0) return states;
  const next = { ...states };
  for (const id of adjacentIds) if ((next[id] ?? 'locked') === 'locked') next[id] = 'available';
  return next;
}

export function assignMiner(miners: MercuryMinerState, slotId: string): MercuryMinerState {
  if (miners.poolCount <= 0) return miners;
  return { poolCount: miners.poolCount - 1,
    assignments: { ...miners.assignments, [slotId]: (miners.assignments[slotId] ?? 0) + 1 } };
}

export function addMiners(miners: MercuryMinerState, count: number): MercuryMinerState {
  return count <= 0 ? miners : { ...miners, poolCount: miners.poolCount + count };
}

export function unassignMiner(miners: MercuryMinerState, slotId: string): MercuryMinerState {
  const current = miners.assignments[slotId] ?? 0;
  if (current <= 0) return miners;
  return { poolCount: miners.poolCount + 1,
    assignments: { ...miners.assignments, [slotId]: current - 1 } };
}

export function reassignMiner(miners: MercuryMinerState, fromId: string,
  toId: string): MercuryMinerState {
  const from = miners.assignments[fromId] ?? 0;
  if (from <= 0) return miners;
  return { poolCount: miners.poolCount, assignments: { ...miners.assignments,
    [fromId]: from - 1, [toId]: (miners.assignments[toId] ?? 0) + 1 } };
}

export function setReservation(reservations: ResourceStore, totals: ResourceStore,
  resource: keyof ResourceStore, amount: number): ResourceStore {
  return { ...reservations, [resource]: Math.max(0, Math.min(totals[resource], amount)) };
}

export function purchaseUpgrade(upgrades: string[], id: string): string[] {
  return upgrades.includes(id) ? upgrades : [...upgrades, id];
}
