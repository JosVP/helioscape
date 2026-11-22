import type { MercuryBuilding, MercurySlot, PlacedBuilding } from '@app/core/models';

const DEFAULT_FOOTPRINT: ReadonlyArray<readonly [number, number]> = [
  [0, 0], [1, 0], [0, 1], [1, 1],
];

/** Resolve a refinery's site from its whole footprint, keeping its origin unchanged. */
export function getMercuryBuildingSlot(
  building: Pick<PlacedBuilding, 'col' | 'row'>,
  definition: MercuryBuilding | undefined,
  slots: readonly MercurySlot[],
): MercurySlot | undefined {
  const isRefinery = definition?.allowedSlotType === 'resource_field'
    || definition?.allowedSlotType === 'refinery';
  const candidates = isRefinery
    ? slots.filter((slot) => slot.slotType === definition?.allowedSlotType
      && (definition?.footprint ?? DEFAULT_FOOTPRINT).some(([dc, dr]) =>
        building.col + dc === slot.col && building.row + dr === slot.row))
    : slots.filter((slot) => slot.col === building.col && slot.row === building.row);
  return candidates.find((slot) => slot.col === building.col && slot.row === building.row)
    ?? candidates[0];
}

export function isMercuryBuildingAtLimit(
  definition: MercuryBuilding,
  buildings: readonly PlacedBuilding[],
): boolean {
  return definition.maxInstances !== null && buildings.filter(
    (building) => building.buildingId === definition.id,
  ).length >= definition.maxInstances;
}