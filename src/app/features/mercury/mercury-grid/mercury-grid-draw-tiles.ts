import type { PlacedBuilding } from '@app/core/models';
import type { DataService } from '@app/core/services/data.service';
import type { MercuryCanvasPalette } from '../mercury-canvas-style-config';
import {
  drawTileDiamond,
  HALF_H,
  HALF_W,
  sortByDepth,
  toScreen,
} from '@app/shared/utils/mercury-isometric.utils';
import { ORIGIN_Y, SLOT_TINTS, TERRAIN_COLORS, type TerrainType } from './mercury-grid.config';
import type { MercuryGridDataService } from './mercury-grid-data.service';
import {
  drawMercuryBuildingSprite,
  getMercuryBuildingSpriteBounds,
} from './mercury-building-sprites';

export function drawGridTile(
  ctx: CanvasRenderingContext2D,
  gridData: MercuryGridDataService,
  col: number,
  row: number,
  terrain: TerrainType,
  occupied: boolean,
  originX: number,
  showGrid: boolean
): void {
  const { x, y } = toScreen(col, row, originX, ORIGIN_Y);
  if (showGrid) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    const colors = TERRAIN_COLORS[terrain];
    drawTileDiamond(ctx, x, y, colors.fill, colors.stroke);
    if (gridData.isNoBuildTile(col, row)) {
      drawTileDiamond(ctx, x, y, '#8f2d2d');
      ctx.strokeStyle = '#c85a5a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - HALF_W + 2, y + 2);
      ctx.lineTo(x + HALF_W - 2, y - 2);
      ctx.moveTo(x - HALF_W + 6, y + HALF_H - 2);
      ctx.lineTo(x + HALF_W - 6, y - HALF_H + 2);
      ctx.stroke();
    }
    const slot = gridData.getSlotAt(col, row);
    const tint = slot && !occupied ? SLOT_TINTS[slot.slotType] : undefined;
    if (tint) {
      drawTileDiamond(ctx, x, y, tint);
      ctx.fillStyle = tint;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawPlacedBuildings(
  ctx: CanvasRenderingContext2D,
  data: DataService,
  imageCache: Map<string, HTMLImageElement>,
  buildings: PlacedBuilding[],
  originX: number,
  timestamp: number,
  reducedMotion: boolean,
  palette: MercuryCanvasPalette
): void {
  for (const building of sortByDepth(buildings)) {
    const { x, y } = toScreen(building.col, building.row, originX, ORIGIN_Y);
    const definition = data.getMercuryBuilding(building.buildingId);
    const drawn = drawMercuryBuildingSprite(
      ctx,
      imageCache,
      x,
      y,
      definition
    );
    if (!drawn) {
      ctx.save();
      ctx.fillStyle = '#888888';
      ctx.fillRect(x - 12, y - 28, 24, 28);
      ctx.restore();
    }
    if (building.status === 'building') {
      const progress =
        building.totalBuildYears > 0 ? building.buildProgressYears / building.totalBuildYears : 0;
      const bounds = getMercuryBuildingSpriteBounds(x, y, definition);
      drawConstructionOverlay(
        ctx,
        bounds.x + bounds.width / 2,
        bounds.y + bounds.height,
        progress,
        timestamp,
        reducedMotion,
        palette
      );
    }
  }
}

function drawConstructionOverlay(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  progress: number,
  timestamp: number,
  reducedMotion: boolean,
  palette: MercuryCanvasPalette
): void {
  const barCx = cx;
  const barCy = cy + 8;
  const barW = 48;
  const barH = 6;
  const barX = barCx - barW / 2;
  const barY = barCy;

  ctx.save();
  if (!reducedMotion) {
    const pulse = Math.sin(timestamp / 400) * 0.12;
    ctx.globalAlpha = 0.18 + pulse;
    ctx.fillStyle = palette.accentGlow;
    ctx.fillRect(barX - 2, barY - 2, barW + 4, barH + 4);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = palette.accent;
  ctx.fillRect(barX, barY, barW * progress, barH);
  if (progress > 0 && progress < 1) {
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = palette.accentGlow;
    ctx.fillRect(barX + barW * progress - 1, barY, 2, barH);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 0.5;
  ctx.strokeRect(barX, barY, barW, barH);
  ctx.restore();
}
