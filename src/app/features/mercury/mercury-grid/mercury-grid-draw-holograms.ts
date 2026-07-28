import type { MercuryBuilding, PlacedBuilding } from '@app/core/models';
import type { DataService } from '@app/core/services/data.service';
import { HALF_H, HALF_W, toScreen } from '@app/shared/utils/mercury-isometric.utils';
import { ORIGIN_Y } from './mercury-grid.config';
import type { MercuryGridDataService } from './mercury-grid-data.service';
import { drawMercuryBuildingSprite } from './mercury-building-sprites';

const VALID_COLOR = '#41e3d1';
const VALID_FILTER = 'sepia(1) saturate(8) hue-rotate(118deg) brightness(1.65)';
const REQUIRED_REFINERY_BY_RESOURCE: Readonly<Record<string, string>> = {
  commonOre: 'mining_outpost',
  rareMetals: 'rare_metals_refinery',
  polarVolatiles: 'volatiles_extractor',
};

export interface MercuryHologramDrawParams {
  readonly ctx: CanvasRenderingContext2D;
  readonly data: DataService;
  readonly buildings: PlacedBuilding[];
  readonly gridData: MercuryGridDataService;
  readonly imageCache: Map<string, HTMLImageElement>;
  readonly selectedBuildingId: string | null;
  readonly originX: number;
  readonly timestamp: number;
  readonly reducedMotion: boolean;
}

export function drawResourceFieldHolograms(params: MercuryHologramDrawParams): void {
  if (!params.selectedBuildingId) return;
  const definition = params.data.getMercuryBuilding(params.selectedBuildingId);
  if (!definition?.resourceFieldType) return;
  const map = params.data.getMercuryMapData();
  if (!map) return;

  for (const field of map.resourceFields ?? []) {
    if (params.gridData.buildingAtTile(field.col, field.row, params.buildings)) continue;
    const requiredId = REQUIRED_REFINERY_BY_RESOURCE[field.resourceType];
    const requiredDefinition = requiredId
      ? params.data.getMercuryBuilding(requiredId)
      : undefined;
    if (!requiredDefinition) continue;
    drawFieldHologram(params, field.col, field.row, field.radius, requiredDefinition);
  }
}

function drawFieldHologram(
  params: MercuryHologramDrawParams,
  col: number,
  row: number,
  radius: number,
  definition: MercuryBuilding
): void {
  const { x, y } = toScreen(col, row, params.originX, ORIGIN_Y);
  const pulse = params.reducedMotion ? 0 : Math.sin(params.timestamp / 420) * 0.08;

  ctxRing(params.ctx, x, y, radius, VALID_COLOR, 0.72 + pulse);
  const drawn = drawMercuryBuildingSprite(params.ctx, params.imageCache, x, y, definition, {
    alpha: 0.68 + pulse,
    filter: VALID_FILTER,
  });
  if (!drawn) drawFallbackHologram(params.ctx, x, y, VALID_COLOR);
}

function ctxRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 5]);
  ctx.beginPath();
  ctx.ellipse(x, y, radius * HALF_W, radius * HALF_H, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawFallbackHologram(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string
): void {
  ctx.save();
  ctx.globalAlpha = 0.6;
  ctx.strokeStyle = color;
  ctx.strokeRect(x - 18, y - 34, 36, 34);
  ctx.strokeRect(x - 5, y - 52, 10, 18);
  ctx.restore();
}
