import { HALF_H, HALF_W, toGrid } from '@app/shared/utils/mercury-isometric.utils';
import {
  GRID_COLS,
  GRID_ROWS,
  ORIGIN_Y,
  VIEW_BOTTOM_Y,
  VIEW_COL_LAST,
  VIEW_COL_OFFSET,
  VIEW_HALF_W,
  VIEW_ROW_LAST,
  VIEW_ROW_OFFSET,
  VIEW_TOP_Y,
  type GridViewportRect,
} from './mercury-grid.config';

export const GRID_SCALE_X = 1.0;
export const GRID_EDGE_ZONE = 100;
export const GRID_EDGE_SPEED = 10;

export function clampPanToViewport(
  panX: number,
  panY: number,
  viewW: number,
  viewH: number,
): { panX: number; panY: number } {
  const maxPanX = Math.max(0, VIEW_HALF_W - viewW / (2 * GRID_SCALE_X));
  const clampedX = Math.max(-maxPanX, Math.min(maxPanX, panX));
  const lo = viewH - VIEW_BOTTOM_Y;
  const hi = -VIEW_TOP_Y;
  const clampedY = lo >= hi ? Math.round((lo + hi) / 2) : Math.max(lo, Math.min(hi, panY));
  return { panX: clampedX, panY: clampedY };
}

export function centerPanOnTile(
  col: number,
  row: number,
  viewW: number,
  viewH: number,
): { panX: number; panY: number } {
  if (viewW <= 0 || viewH <= 0) {
    return { panX: 0, panY: 0 };
  }
  return {
    panX: -((col - row) * HALF_W),
    panY: viewH / 2 - ORIGIN_Y - (col + row) * HALF_H,
  };
}

export function computeViewportRect(
  viewW: number,
  viewH: number,
  panX: number,
  panY: number,
): GridViewportRect | null {
  if (viewW <= 0 || viewH <= 0) return null;
  const originX = viewW / 2;
  const corners = [
    { x: 0, y: 0 },
    { x: viewW, y: 0 },
    { x: 0, y: viewH },
    { x: viewW, y: viewH },
  ];

  const tiles = corners.map((corner) => {
    const drawX = originX + (corner.x - originX) / GRID_SCALE_X;
    const grid = toGrid(drawX - panX, corner.y - panY, originX, ORIGIN_Y);
    return {
      col: Math.max(0, Math.min(GRID_COLS - 1, grid.col)),
      row: Math.max(0, Math.min(GRID_ROWS - 1, grid.row)),
    };
  });

  const minCol = Math.min(...tiles.map((tile) => tile.col));
  const maxCol = Math.max(...tiles.map((tile) => tile.col));
  const minRow = Math.min(...tiles.map((tile) => tile.row));
  const maxRow = Math.max(...tiles.map((tile) => tile.row));

  return {
    col: minCol,
    row: minRow,
    cols: maxCol - minCol + 1,
    rows: maxRow - minRow + 1,
  };
}

export function applyEdgeScrollToPan(
  panX: number,
  panY: number,
  edgeX: number,
  edgeY: number,
  viewW: number,
  viewH: number,
): { panX: number; panY: number; moved: boolean } {
  const hSpeed = GRID_EDGE_SPEED * (HALF_W / HALF_H) / GRID_SCALE_X;
  const vSpeed = GRID_EDGE_SPEED;
  let nextPanX = panX;
  let nextPanY = panY;
  let moved = false;

  if (edgeX < GRID_EDGE_ZONE) { nextPanX += hSpeed; moved = true; }
  if (edgeX > viewW - GRID_EDGE_ZONE) { nextPanX -= hSpeed; moved = true; }
  if (edgeY < GRID_EDGE_ZONE) { nextPanY += vSpeed; moved = true; }
  if (edgeY > viewH - GRID_EDGE_ZONE) { nextPanY -= vSpeed; moved = true; }

  const clamped = clampPanToViewport(nextPanX, nextPanY, viewW, viewH);
  return { panX: clamped.panX, panY: clamped.panY, moved };
}

export function moveKeyboardTile(current: { col: number; row: number } | null, dc: number, dr: number) {
  const base = current ?? {
    col: Math.floor((VIEW_COL_OFFSET + VIEW_COL_LAST) / 2),
    row: Math.floor((VIEW_ROW_OFFSET + VIEW_ROW_LAST) / 2),
  };
  return {
    col: Math.max(VIEW_COL_OFFSET, Math.min(VIEW_COL_LAST, base.col + dc)),
    row: Math.max(VIEW_ROW_OFFSET, Math.min(VIEW_ROW_LAST, base.row + dr)),
  };
}
