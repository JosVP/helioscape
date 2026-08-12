import { describe, expect, it, vi } from 'vitest';
import type { PlacedBuilding } from '@app/core/models';
import type { MercuryGridDataService } from './mercury-grid-data.service';
import {
  buildOccupiedMercuryTileIndices,
  forEachVisibleMercuryTile,
  mercuryTileIndex,
} from './mercury-grid-visible-tiles';

describe('Mercury visible tile helpers', () => {
  it('visits only the viewport plus one tile of margin in depth order', () => {
    const visited: Array<{ col: number; row: number }> = [];
    forEachVisibleMercuryTile(
      { col: 10, row: 20, cols: 2, rows: 2 },
      (col, row) => visited.push({ col, row }),
    );

    expect(visited).toHaveLength(16);
    expect(visited.every(({ col }) => col >= 9 && col <= 12)).toBe(true);
    expect(visited.every(({ row }) => row >= 19 && row <= 22)).toBe(true);
    const depths = visited.map(({ col, row }) => col + row);
    expect(depths).toEqual([...depths].sort((a, b) => a - b));
  });

  it('builds occupancy once from building footprints', () => {
    const gridData = {
      getFootprint: vi.fn(() => [[0, 0], [1, 0], [0, 1]]),
    } as unknown as MercuryGridDataService;
    const buildings = [{ buildingId: 'mine', col: 5, row: 7 }] as PlacedBuilding[];

    const occupied = buildOccupiedMercuryTileIndices(gridData, buildings);

    expect(occupied).toEqual(new Set([
      mercuryTileIndex(5, 7),
      mercuryTileIndex(6, 7),
      mercuryTileIndex(5, 8),
    ]));
    expect(gridData.getFootprint).toHaveBeenCalledOnce();
  });
});
