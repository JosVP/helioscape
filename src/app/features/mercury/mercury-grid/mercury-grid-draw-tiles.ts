import type { PlacedBuilding } from '@app/core/models';
import { drawTileDiamond, HALF_H, HALF_W, toScreen } from '@app/shared/utils/mercury-isometric.utils';
import { ORIGIN_Y, SLOT_TINTS, TERRAIN_COLORS, type TerrainType } from './mercury-grid.config';
import type { MercuryGridDataService } from './mercury-grid-data.service';

export function drawGridTile(
  ctx: CanvasRenderingContext2D,
  gridData: MercuryGridDataService,
  imageCache: Map<string, HTMLImageElement>,
  col: number,
  row: number,
  terrain: TerrainType,
  building: PlacedBuilding | undefined,
  originX: number,
  timestamp: number,
  reducedMotion: boolean,
): void {
  const { x, y } = toScreen(col, row, originX, ORIGIN_Y);
  const colors = TERRAIN_COLORS[terrain];
  drawTileDiamond(ctx, x, y, colors.fill, colors.stroke);

  if (gridData.isNoBuildTile(col, row)) {
    ctx.save();
    ctx.globalAlpha = 0.24;
    drawTileDiamond(ctx, x, y, '#8f2d2d');
    ctx.globalAlpha = 0.38;
    ctx.strokeStyle = '#c85a5a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - HALF_W + 2, y + 2);
    ctx.lineTo(x + HALF_W - 2, y - 2);
    ctx.moveTo(x - HALF_W + 6, y + HALF_H - 2);
    ctx.lineTo(x + HALF_W - 6, y - HALF_H + 2);
    ctx.stroke();
    ctx.restore();
  }

  const slot = gridData.getSlotAt(col, row);
  if (slot && !building) {
    const tint = SLOT_TINTS[slot.slotType];
    if (tint) {
      ctx.save();
      ctx.globalAlpha = 0.18;
      drawTileDiamond(ctx, x, y, tint);
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = tint;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  if (building) {
    drawBuildingSprite(ctx, imageCache, x, y, building);
    if (building.status === 'building') {
      const progress = building.totalBuildYears > 0
        ? building.buildProgressYears / building.totalBuildYears
        : 0;
      drawConstructionOverlay(ctx, x, y, progress, timestamp, reducedMotion);
    }
  }
}

function drawBuildingSprite(
  ctx: CanvasRenderingContext2D,
  imageCache: Map<string, HTMLImageElement>,
  cx: number,
  cy: number,
  building: PlacedBuilding,
): void {
  const key = building.buildingId;
  let img = imageCache.get(key);
  if (!img) {
    img = new Image();
    img.src = `/assets/svg/buildings/${key.replaceAll('_', '-')}.svg`;
    imageCache.set(key, img);
  }

  if (!img.complete || img.naturalWidth === 0) {
    ctx.save();
    ctx.fillStyle = '#888888';
    ctx.fillRect(cx - 12, cy - 28, 24, 28);
    ctx.restore();
    return;
  }

  ctx.drawImage(img, cx - 32, cy + HALF_H - 64, 64, 64);
}

function drawConstructionOverlay(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  progress: number,
  timestamp: number,
  reducedMotion: boolean,
): void {
  const barCx = cx;
  const barCy = cy + HALF_H + 8;
  const barW = 48;
  const barH = 6;
  const barX = barCx - barW / 2;
  const barY = barCy;

  ctx.save();
  if (!reducedMotion) {
    const pulse = Math.sin(timestamp / 400) * 0.12;
    ctx.globalAlpha = 0.18 + pulse;
    ctx.fillStyle = '#f5a623';
    ctx.fillRect(barX - 2, barY - 2, barW + 4, barH + 4);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#c8861e';
  ctx.fillRect(barX, barY, barW * progress, barH);
  if (progress > 0 && progress < 1) {
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = '#e8a030';
    ctx.fillRect(barX + barW * progress - 1, barY, 2, barH);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 0.5;
  ctx.strokeRect(barX, barY, barW, barH);
  ctx.restore();
}
