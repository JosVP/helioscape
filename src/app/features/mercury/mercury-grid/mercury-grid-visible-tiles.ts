import type { PlacedBuilding } from '@app/core/models';
import type { MercuryGridDataService } from './mercury-grid-data.service';
import {
  GRID_COLS,
  GRID_ROWS,
  type GridViewportRect,
} from './mercury-grid.config';

const VISIBLE_TILE_MARGIN = 1;

export function buildOccupiedMercuryTileIndices(
  gridData: MercuryGridDataService,
  buildings: readonly PlacedBuilding[],
): ReadonlySet<number> {
  const occupied = new Set<number>();
  for (const building of buildings) {
    for (const [dc, dr] of gridData.getFootprint(building.buildingId)) {
      occupied.add(mercuryTileIndex(building.col + dc, building.row + dr));
    }
  }
  return occupied;
}

export function forEachVisibleMercuryTile(
  viewport: GridViewportRect,
  visit: (col: number, row: number) => void,
): void {
  const colMin = Math.max(0, viewport.col - VISIBLE_TILE_MARGIN);
  const rowMin = Math.max(0, viewport.row - VISIBLE_TILE_MARGIN);
  const colMax = Math.min(
    GRID_COLS - 1,
    viewport.col + viewport.cols - 1 + VISIBLE_TILE_MARGIN,
  );
  const rowMax = Math.min(
    GRID_ROWS - 1,
    viewport.row + viewport.rows - 1 + VISIBLE_TILE_MARGIN,
  );

  for (let depth = colMin + rowMin; depth <= colMax + rowMax; depth += 1) {
    const firstCol = Math.max(colMin, depth - rowMax);
    const lastCol = Math.min(colMax, depth - rowMin);
    for (let col = firstCol; col <= lastCol; col += 1) {
      visit(col, depth - col);
    }
  }
}

export function mercuryTileIndex(col: number, row: number): number {
  return row * GRID_COLS + col;
}
