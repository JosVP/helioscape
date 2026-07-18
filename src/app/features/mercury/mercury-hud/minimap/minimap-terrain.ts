import type { MercuryMapData } from '@app/core/models';

export type MinimapRgb = [number, number, number];

export const MINIMAP_TERRAIN_RGB: Record<string, MinimapRgb> = {
  polar: [90, 122, 154],
  flat: [196, 164, 107],
  crater_rim: [154, 136, 112],
  crater: [42, 53, 80],
};

export function buildMinimapRowTerrainColors(map: MercuryMapData): MinimapRgb[] {
  const flatRgb = MINIMAP_TERRAIN_RGB['flat'] as MinimapRgb;
  const rowRgb = new Array<MinimapRgb>(map.gridRows);
  rowRgb.fill(flatRgb);
  for (const rule of map.terrainRules) {
    const rgb = MINIMAP_TERRAIN_RGB[rule.type] ?? flatRgb;
    for (let r = rule.rowMin; r <= Math.min(rule.rowMax, map.gridRows - 1); r++) rowRgb[r] = rgb;
  }
  return rowRgb;
}

export function buildMinimapCraterSet(map: MercuryMapData): Set<string> {
  const craterSet = new Set<string>();
  for (const ov of map.craterOverrides) {
    for (let c = ov.colMin; c <= ov.colMax; c++) {
      for (let r = ov.rowMin; r <= ov.rowMax; r++) craterSet.add(`${c},${r}`);
    }
  }
  return craterSet;
}

export function minimapSlotTint(slotType: string): string {
  if (slotType === 'mining_location') return '#ffcc44';
  if (slotType === 'refinery') return '#88bbff';
  if (slotType === 'mass_driver') return '#ff8844';
  if (slotType === 'fusion_reactor') return '#cc44ff';
  return '#9ca3af';
}
