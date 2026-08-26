import type { MercuryMapData, MercuryResourceField } from '@app/core/models';

export function getMercuryResourceFieldAt(
  map: MercuryMapData,
  col: number,
  row: number
): MercuryResourceField | null {
  for (const field of map.resourceFields ?? []) {
    const dc = col - field.col;
    const dr = row - field.row;
    if (Math.sqrt(dc * dc + dr * dr) <= field.radius) return field;
  }
  return null;
}

export function getMercuryTerrainAt(map: MercuryMapData, col: number, row: number): string {
  const terrainOverride = map.terrainOverrides?.find(
    (candidate) => candidate.col === col && candidate.row === row
  );
  if (terrainOverride) return terrainOverride.type;

  const field = getMercuryResourceFieldAt(map, col, row);
  if (field) {
    const dc = col - field.col;
    const dr = row - field.row;
    const distance = Math.sqrt(dc * dc + dr * dr);
    return distance >= field.radius - 1 ? 'crater_rim' : 'crater';
  }

  for (const override of map.craterOverrides) {
    if (
      col >= override.colMin &&
      col <= override.colMax &&
      row >= override.rowMin &&
      row <= override.rowMax
    ) {
      return 'crater';
    }
  }

  if (map.terminator) {
    const rowFraction = Math.max(0, Math.min(1, row / Math.max(1, map.gridRows - 1)));
    const boundary =
      map.terminator.colAtTop +
      (map.terminator.colAtBottom - map.terminator.colAtTop) * rowFraction;
    return col >= boundary ? map.terminator.shadowTerrain : map.terminator.litTerrain;
  }

  const safeRow = Math.max(0, Math.min(map.gridRows - 1, row));
  return (
    map.terrainRules.find((rule) => safeRow >= rule.rowMin && safeRow <= rule.rowMax)?.type ??
    'flat'
  );
}
