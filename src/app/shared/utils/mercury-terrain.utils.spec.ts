import { describe, expect, it } from 'vitest';
import type { MercuryMapData } from '@app/core/models';
import { getMercuryResourceFieldAt, getMercuryTerrainAt } from './mercury-terrain.utils';

const MAP: MercuryMapData = {
  gridCols: 128,
  gridRows: 128,
  terrainRules: [{ type: 'flat', rowMin: 0, rowMax: 127 }],
  craterOverrides: [],
  terminator: {
    colAtTop: 110,
    colAtBottom: 50,
    litTerrain: 'flat',
    shadowTerrain: 'polar',
  },
  resourceFields: [
    {
      slotId: 'ore_field',
      col: 40,
      row: 40,
      radius: 5,
      resourceType: 'rareMetals',
    },
  ],
  slots: [],
  miningLocations: [],
  startingZones: [],
};

describe('Mercury terrain map', () => {
  it('applies a single-tile override without changing its neighbour', () => {
    const map = {
      ...MAP,
      terrainOverrides: [{ col: 100, row: 0, type: 'polar' }],
    };

    expect(getMercuryTerrainAt(map, 100, 0)).toBe('polar');
    expect(getMercuryTerrainAt(map, 99, 0)).toBe('flat');
  });

  it('moves the lit-shadow boundary diagonally across the surface', () => {
    expect(getMercuryTerrainAt(MAP, 100, 0)).toBe('flat');
    expect(getMercuryTerrainAt(MAP, 111, 0)).toBe('polar');
    expect(getMercuryTerrainAt(MAP, 60, 127)).toBe('polar');
  });

  it('renders resource fields as crater basins with rims', () => {
    expect(getMercuryTerrainAt(MAP, 40, 40)).toBe('crater');
    expect(getMercuryTerrainAt(MAP, 45, 40)).toBe('crater_rim');
    expect(getMercuryResourceFieldAt(MAP, 42, 41)?.slotId).toBe('ore_field');
  });
});
