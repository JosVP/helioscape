import type { MercuryBuilding, PlacementResult } from '@app/core/models';
import {
  drawTileDiamond,
  HALF_H,
  HALF_W,
  isInBounds,
  toScreen,
} from '@app/shared/utils/mercury-isometric.utils';
import { drawMercuryBuildingSprite } from './mercury-building-sprites';
import { GRID_COLS, GRID_ROWS, ORIGIN_Y } from './mercury-grid.config';

const VALID_COLOR = '#44ff88';
const BLOCKED_COLOR = '#ff4444';
const PREVIEW_FILTER = 'sepia(1) saturate(8) hue-rotate(118deg) brightness(1.65)';

export interface MercuryPlacementPreviewParams {
  readonly ctx: CanvasRenderingContext2D;
  readonly imageCache: Map<string, HTMLImageElement>;
  readonly definition: MercuryBuilding | undefined;
  readonly placement: PlacementResult;
  readonly anchorCol: number;
  readonly anchorRow: number;
  readonly originX: number;
  readonly timestamp: number;
  readonly reducedMotion: boolean;
}

export function drawPlacementPreview(params: MercuryPlacementPreviewParams): void {
  const { x, y } = toScreen(params.anchorCol, params.anchorRow, params.originX, ORIGIN_Y);
  const pulse = params.reducedMotion ? 0 : Math.sin(params.timestamp / 420) * 0.08;
  const drawn = drawMercuryBuildingSprite(
    params.ctx,
    params.imageCache,
    x,
    y,
    params.definition,
    { alpha: 0.68 + pulse, filter: PREVIEW_FILTER }
  );
  if (!drawn) drawFallbackPreview(params.ctx, x, y);

  const blocked = new Set(params.placement.blockedTiles.map(([col, row]) => `${col},${row}`));
  for (const [col, row] of params.placement.footprintTiles) {
    if (!isInBounds(col, row, GRID_COLS, GRID_ROWS)) continue;
    drawPlacementTile(params, col, row, blocked.has(`${col},${row}`));
  }
}

function drawPlacementTile(
  params: MercuryPlacementPreviewParams,
  col: number,
  row: number,
  blocked: boolean
): void {
  const color = blocked ? BLOCKED_COLOR : VALID_COLOR;
  const { x, y } = toScreen(col, row, params.originX, ORIGIN_Y);
  const breathe = params.reducedMotion ? 0 : Math.sin(params.timestamp / 450) * 0.12;
  params.ctx.save();
  params.ctx.globalAlpha = 0.45;
  drawTileDiamond(params.ctx, x, y, color);
  params.ctx.globalAlpha = (blocked ? 0.5 : 0.7) + breathe;
  params.ctx.strokeStyle = color;
  params.ctx.lineWidth = blocked ? 1 : 1.5;
  params.ctx.beginPath();
  params.ctx.moveTo(x, y - HALF_H - 2);
  params.ctx.lineTo(x + HALF_W + 2, y);
  params.ctx.lineTo(x, y + HALF_H + 2);
  params.ctx.lineTo(x - HALF_W - 2, y);
  params.ctx.closePath();
  params.ctx.stroke();
  params.ctx.restore();
}

function drawFallbackPreview(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.globalAlpha = 0.6;
  ctx.strokeStyle = '#41e3d1';
  ctx.strokeRect(x - 18, y - 34, 36, 34);
  ctx.strokeRect(x - 5, y - 52, 10, 18);
  ctx.restore();
}
