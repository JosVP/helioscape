import { VIEW_COL_OFFSET, VIEW_ROW_OFFSET } from './mercury-grid.config';

const TERRAIN_LABELS: Record<string, string> = {
  polar: 'Polar Ice',
  flat: 'Sunlit Plains',
  crater_rim: 'Crater Rim',
  crater: 'Deep Crater',
};

const SLOT_LABELS: Record<string, string> = {
  mining_location: 'Mining Location',
  refinery: 'Refinery Slot',
  mass_driver: 'Mass Driver Site',
  fusion_reactor: 'Fusion Reactor Site',
};

export function displayMercuryCol(col: number): number {
  return col - VIEW_COL_OFFSET + 1;
}

export function displayMercuryRow(row: number): number {
  return row - VIEW_ROW_OFFSET + 1;
}

export function formatMercuryTerrainLabel(terrain: string): string {
  return TERRAIN_LABELS[terrain] ?? terrain;
}

export function formatMercurySlotLabel(slotType: string): string {
  return SLOT_LABELS[slotType] ?? slotType;
}

export function formatPlacementAnnouncement(baseAnnouncement: string, col: number, row: number): string {
  if (!baseAnnouncement.endsWith('started.')) {
    return baseAnnouncement;
  }
  return `${baseAnnouncement.slice(0, -1)} at column ${displayMercuryCol(col)}, row ${displayMercuryRow(row)}.`;
}
