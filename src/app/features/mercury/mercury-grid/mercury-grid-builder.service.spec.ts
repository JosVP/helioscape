import { describe, expect, it } from 'vitest';
import type { MercuryMapData, MercuryTerrainOverride } from '@app/core/models';
import { buildMercuryMapExport } from './mercury-grid-builder.service';

const MAP: MercuryMapData = {
  gridCols: 128,
  gridRows: 128,
  terrainRules: [{ type: 'flat', rowMin: 0, rowMax: 127 }],
  craterOverrides: [],
  terrainOverrides: [
    { col: 4, row: 3, type: 'crater' },
    { col: 2, row: 1, type: 'polar' },
  ],
  slots: [],
  miningLocations: [],
  startingZones: [],
};

describe('Mercury grid builder export', () => {
  it('merges edits over authored overrides and sorts them by row and column', () => {
    const edits = new Map<string, MercuryTerrainOverride>([
      ['4,3', { col: 4, row: 3, type: 'flat' }],
      ['1,1', { col: 1, row: 1, type: 'crater_rim' }],
    ]);

    const exported = buildMercuryMapExport(MAP, edits);

    expect(exported.terrainOverrides).toEqual([
      { col: 1, row: 1, type: 'crater_rim' },
      { col: 2, row: 1, type: 'polar' },
      { col: 4, row: 3, type: 'flat' },
    ]);
    expect(MAP.terrainOverrides?.[0]?.type).toBe('crater');
  });
});
