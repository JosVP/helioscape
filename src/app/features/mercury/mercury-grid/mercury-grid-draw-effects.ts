import type { PlacedBuilding } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import {
  drawTileDiamond,
  HALF_H,
  HALF_W,
  isInBounds,
  toScreen,
} from '@app/shared/utils/mercury-isometric.utils';
import {
  GRID_COLS,
  GRID_ROWS,
  ORIGIN_Y,
  type GridViewportRect,
  type TilePos,
} from './mercury-grid.config';
import type { MercuryGridDataService } from './mercury-grid-data.service';

export function drawHoverPreview(
  ctx: CanvasRenderingContext2D,
  footprintTiles: TilePos[],
  originX: number,
  timestamp: number,
  reducedMotion: boolean,
  valid: boolean
): void {
  const fillColor = valid ? '#44ff88' : '#ff4444';
  ctx.save();
  for (const tile of footprintTiles) {
    if (!isInBounds(tile.col, tile.row, GRID_COLS, GRID_ROWS)) continue;
    const { x, y } = toScreen(tile.col, tile.row, originX, ORIGIN_Y);
    ctx.globalAlpha = 0.45;
    drawTileDiamond(ctx, x, y, fillColor);
    const breathe = reducedMotion ? 0 : Math.sin(timestamp / 450) * 0.12;
    ctx.globalAlpha = (valid ? 0.7 : 0.5) + breathe;
    ctx.strokeStyle = fillColor;
    ctx.lineWidth = valid ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(x, y - HALF_H - 2);
    ctx.lineTo(x + HALF_W + 2, y);
    ctx.lineTo(x, y + HALF_H + 2);
    ctx.lineTo(x - HALF_W - 2, y);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  imageCache: Map<string, HTMLImageElement>,
  backdropKey: string,
  originX: number
): void {
  const backdrop = imageCache.get(backdropKey);
  if (!backdrop || !backdrop.complete || backdrop.naturalWidth === 0) return;

  const top = toScreen(0, 0, originX, ORIGIN_Y);
  const right = toScreen(GRID_COLS - 1, 0, originX, ORIGIN_Y);
  const left = toScreen(0, GRID_ROWS - 1, originX, ORIGIN_Y);
  const bottom = toScreen(GRID_COLS - 1, GRID_ROWS - 1, originX, ORIGIN_Y);
  const minX = left.x - HALF_W;
  const maxX = right.x + HALF_W;
  const minY = top.y - HALF_H;
  const maxY = bottom.y + HALF_H;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(top.x, minY);
  ctx.lineTo(maxX, right.y);
  ctx.lineTo(bottom.x, maxY);
  ctx.lineTo(minX, left.y);
  ctx.closePath();
  ctx.clip();
  ctx.globalAlpha = 1;
  ctx.imageSmoothingEnabled = true;
  // Same behavior as background-size: 100% 100% on the full 2:1 grid bounds.
  ctx.drawImage(backdrop, minX, minY, maxX - minX, maxY - minY);
  ctx.restore();
}

export function drawConveyors(
  ctx: CanvasRenderingContext2D,
  data: DataService,
  timestamp: number,
  buildings: PlacedBuilding[],
  originX: number
): void {
  const phase = (timestamp / 2000) % 1;
  for (const building of buildings) {
    if (building.status !== 'operational') continue;
    const def = data.getMercuryBuilding(building.buildingId);
    if (!def || def.energyDrawGw <= 0) continue;
    const { x, y } = toScreen(building.col, building.row, originX, ORIGIN_Y);
    ctx.save();
    ctx.globalAlpha = 0.36;
    ctx.strokeStyle = '#e8a030';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i += 1) {
      const offset = ((phase + i * 0.24) % 1) * 22;
      const px = x - 18 + offset;
      const py = y + 10;
      ctx.beginPath();
      ctx.moveTo(px - 3, py - 3);
      ctx.lineTo(px, py);
      ctx.lineTo(px - 3, py + 3);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawMinerMarkers(
  ctx: CanvasRenderingContext2D,
  data: DataService,
  gameState: GameStateService,
  originX: number
): void {
  const entries = Object.entries(gameState.mercuryMiners().assignments).filter(
    ([, count]) => count > 0
  );
  for (const [slotId, count] of entries) {
    const slot = data.getMercurySlot(slotId);
    if (!slot) continue;
    const { x, y } = toScreen(slot.col, slot.row, originX, ORIGIN_Y);
    const markerX = x + 14;
    const markerY = y - 10;
    ctx.save();
    ctx.fillStyle = '#ffcc44';
    ctx.beginPath();
    ctx.arc(markerX, markerY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2f2923';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#1a1520';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(count), markerX, markerY + 0.5);
    ctx.restore();
  }
}

export function drawLaunchAnimations(
  ctx: CanvasRenderingContext2D,
  timestamp: number,
  buildings: PlacedBuilding[],
  originX: number
): void {
  const launchPads = buildings.filter(
    (building) => building.buildingId === 'launch_pad' && building.status === 'operational'
  );
  for (const [index, building] of launchPads.entries()) {
    const phase = (timestamp / 3000 + index * 0.3) % 1;
    if (phase > 0.15) continue;
    const { x, y } = toScreen(building.col, building.row, originX, ORIGIN_Y);
    const centerY = y + HALF_H - phase * 60;
    const alpha = Math.max(0, 1 - phase / 0.15);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#f4d995';
    ctx.fillRect(x - 2, centerY - 10, 4, 10);
    ctx.fillStyle = '#ff8c4f';
    ctx.fillRect(x - 1.5, centerY + 1, 3, 4);
    ctx.restore();
  }
}

export function drawDebugOverlay(
  ctx: CanvasRenderingContext2D,
  gridData: MercuryGridDataService,
  viewport: GridViewportRect,
  buildings: PlacedBuilding[],
  originX: number
): void {
  const colMin = Math.max(0, viewport.col - 1);
  const rowMin = Math.max(0, viewport.row - 1);
  const colMax = Math.min(GRID_COLS - 1, viewport.col + viewport.cols + 1);
  const rowMax = Math.min(GRID_ROWS - 1, viewport.row + viewport.rows + 1);
  const occupied = new Set<string>();
  for (const building of buildings) {
    for (const [dc, dr] of gridData.getFootprint(building.buildingId)) {
      occupied.add(`${building.col + dc},${building.row + dr}`);
    }
  }

  ctx.save();
  ctx.font = '8px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let row = rowMin; row <= rowMax; row += 1) {
    for (let col = colMin; col <= colMax; col += 1) {
      const { x, y } = toScreen(col, row, originX, ORIGIN_Y);
      const key = `${col},${row}`;
      const slot = gridData.getSlotAt(col, row);
      const isNoBuild = gridData.isNoBuildTile(col, row);
      const isOccupied = occupied.has(key);
      ctx.fillStyle = 'rgba(16, 18, 26, 0.75)';
      ctx.fillRect(x - 17, y - 7, 34, 14);
      ctx.fillStyle = '#d3dae5';
      ctx.fillText(`${col},${row}`, x, y);
      const markerY = y + 9;
      ctx.fillStyle = slot ? '#7fb0ff' : '#5f6570';
      ctx.fillRect(x - 12, markerY, 5, 5);
      ctx.fillStyle = isOccupied ? '#f2c56b' : '#59606b';
      ctx.fillRect(x - 2, markerY, 5, 5);
      ctx.fillStyle = isNoBuild ? '#db6b6b' : '#59606b';
      ctx.fillRect(x + 8, markerY, 5, 5);
    }
  }
  ctx.restore();
}
