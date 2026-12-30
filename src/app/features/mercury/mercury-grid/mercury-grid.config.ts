import type { PlacementReason, PlacedBuilding } from '@app/core/models';
import type { HALF_H, HALF_W } from '@app/shared/utils/mercury-isometric.utils';
import { sortByDepth } from '@app/shared/utils/mercury-isometric.utils';

export const GRID_COLS = 128;
export const GRID_ROWS = 128;
export const ORIGIN_Y = 80;
export const VIEW_COLS = 44;
export const VIEW_ROWS = 64;
export const VIEW_COL_OFFSET = (GRID_COLS - VIEW_COLS) / 2;
export const VIEW_ROW_OFFSET = (GRID_ROWS - VIEW_ROWS) / 2;
export const VIEW_COL_LAST = VIEW_COL_OFFSET + VIEW_COLS - 1;
export const VIEW_ROW_LAST = VIEW_ROW_OFFSET + VIEW_ROWS - 1;
export const VIEW_HALF_W = (VIEW_COL_LAST - VIEW_ROW_OFFSET) * 32;
export const VIEW_TOP_Y = ORIGIN_Y + (VIEW_COL_OFFSET + VIEW_ROW_OFFSET) * 16 - 16;
export const VIEW_BOTTOM_Y = ORIGIN_Y + (VIEW_COL_LAST + VIEW_ROW_LAST) * 16 + 16;
export const GRID_HALF_W = GRID_COLS * 32;
export const GRID_TOP_Y = ORIGIN_Y - 16;
export const GRID_BOTTOM_Y = ORIGIN_Y + (GRID_COLS + GRID_ROWS - 1) * 16;
export const RENDER_COLS = GRID_COLS;
export const RENDER_ROWS = GRID_ROWS;
export const BACKDROP_KEY = '__mercury_backdrop';
export const DEFAULT_FOOTPRINT: readonly [number, number][] = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
];

export type TerrainType = 'polar' | 'flat' | 'crater_rim' | 'crater';
export interface TilePos {
  col: number;
  row: number;
}
export interface GridViewportRect {
  col: number;
  row: number;
  cols: number;
  rows: number;
}

export const PLACEMENT_REASON_LABELS: Record<PlacementReason, string> = {
  wrong_slot_type: 'Cannot place here: this slot is not compatible.',
  reserved_slot: 'Cannot place here: this site is reserved for another building.',
  occupied: 'Cannot place here: another structure occupies part of this footprint.',
  out_of_bounds: 'Cannot place here: the footprint is outside the buildable area.',
  research_required: 'Complete the required research before placing this building.',
  insufficient_materials: 'Cannot place here: insufficient materials.',
  instance_limit: 'We cannot build more: this building has reached its limit (including construction).',
  no_build: 'Cannot place here: this tile cannot be built on.',
};

export const TERRAIN_COLORS: Record<TerrainType, { fill: string; stroke: string }> = {
  polar: { fill: '#5a7a9a', stroke: '#4a6a8a' },
  flat: { fill: '#c4a46b', stroke: '#b09050' },
  crater_rim: { fill: '#9a8870', stroke: '#8a7860' },
  crater: { fill: '#2a3550', stroke: '#1a2540' },
};

export const SLOT_TINTS: Partial<Record<string, string>> = {
  mining_location: '#ffcc44',
  resource_field: '#41e3d1',
  refinery: '#88bbff',
  mass_driver: '#ff8844',
  fusion_reactor: '#cc44ff',
};

export const ALL_TILES: TilePos[] = sortByDepth(
  Array.from({ length: RENDER_ROWS }, (_, row) =>
    Array.from({ length: RENDER_COLS }, (_, col) => ({ col, row }))
  ).flat()
);
