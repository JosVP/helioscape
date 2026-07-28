import type { MercuryMapData } from '@app/core/models';
import { getMercuryTerrainAt } from '@app/shared/utils/mercury-terrain.utils';

export type MinimapRgb = [number, number, number];

export interface MinimapTerrainPoint {
  readonly x: number;
  readonly y: number;
}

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

export function drawMinimapTerrain(
  ctx: CanvasRenderingContext2D,
  map: MercuryMapData,
  width: number,
  height: number,
  toMini: (col: number, row: number) => MinimapTerrainPoint
): void {
  const rowRgb = buildMinimapRowTerrainColors(map);
  const craterSet = buildMinimapCraterSet(map);
  const craterRgb = MINIMAP_TERRAIN_RGB['crater'] as MinimapRgb;
  const imageData = ctx.createImageData(width, height);
  const data = imageData.data;

  for (let row = 0; row < map.gridRows; row++) {
    for (let col = 0; col < map.gridCols; col++) {
      const terrain = getMercuryTerrainAt(map, col, row);
      const [r, g, b] = craterSet.has(`${col},${row}`)
        ? craterRgb
        : (MINIMAP_TERRAIN_RGB[terrain] ?? rowRgb[row]);
      const { x, y } = toMini(col, row);
      const px = Math.round(x);
      const py = Math.round(y);
      if (px < 0 || px >= width || py < 0 || py >= height) continue;
      const idx = (py * width + px) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;

      // Bleed right by one pixel to cover isometric projection rounding gaps.
      if (px + 1 < width) {
        const rightIdx = (py * width + px + 1) * 4;
        data[rightIdx] = r;
        data[rightIdx + 1] = g;
        data[rightIdx + 2] = b;
        data[rightIdx + 3] = 255;
      }
    }
  }
  ctx.putImageData(imageData, 0, 0);
}

export function minimapSlotTint(slotType: string): string {
  if (slotType === 'mining_location' || slotType === 'resource_field') return '#41e3d1';
  if (slotType === 'refinery') return '#88bbff';
  if (slotType === 'mass_driver') return '#ff8844';
  if (slotType === 'fusion_reactor') return '#cc44ff';
  return '#9ca3af';
}
