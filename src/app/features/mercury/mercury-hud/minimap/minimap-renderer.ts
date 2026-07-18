import type { MercuryMapData, PlacedBuilding } from '@app/core/models';
import {
  MINIMAP_TERRAIN_RGB,
  buildMinimapCraterSet,
  buildMinimapRowTerrainColors,
  minimapSlotTint,
  type MinimapRgb,
} from './minimap-terrain';

export interface MinimapViewportRect {
  readonly col: number;
  readonly row: number;
  readonly cols: number;
  readonly rows: number;
}

export interface MinimapPoint {
  readonly x: number;
  readonly y: number;
}

export interface MinimapRenderInput {
  readonly ctx: CanvasRenderingContext2D;
  readonly canvas: HTMLCanvasElement;
  readonly map: MercuryMapData;
  readonly buildings: readonly PlacedBuilding[];
  readonly highlightZones: boolean;
  readonly hoveredZoneId: string | null;
  readonly viewport: MinimapViewportRect | null;
}

export function canvasPixelToMinimapTile(
  map: MercuryMapData,
  canvas: HTMLCanvasElement,
  x: number,
  y: number
): { col: number; row: number } {
  const totalSpan = Math.max(1, map.gridCols + map.gridRows - 2);
  const miniHalfW = canvas.width / totalSpan;
  const miniHalfH = canvas.height / totalSpan;
  const cx = canvas.width / 2;
  const col = Math.max(0, Math.min(map.gridCols - 1, Math.round(((x - cx) / miniHalfW + y / miniHalfH) / 2)));
  const row = Math.max(0, Math.min(map.gridRows - 1, Math.round((y / miniHalfH - (x - cx) / miniHalfW) / 2)));
  return { col, row };
}

export function getMinimapZoneAtTile(map: MercuryMapData, col: number, row: number): string | null {
  for (const zone of map.startingZones) {
    const { colMin, colMax, rowMin, rowMax } = zone.seedArea;
    if (col >= colMin && col <= colMax && row >= rowMin && row <= rowMax) return zone.id;
  }
  return null;
}

export function drawMercuryMinimap(input: MinimapRenderInput): void {
  const { ctx, canvas, map } = input;
  const w = canvas.width;
  const h = canvas.height;
  const toMini = createMiniProjector(map, w, h);

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#131418';
  ctx.fillRect(0, 0, w, h);

  drawTerrain(ctx, map, w, h, toMini);
  drawNoBuildZones(ctx, map, w, h, toMini);
  drawSlots(ctx, map, toMini);
  drawBuildings(ctx, input.buildings, toMini);
  drawZonesOrViewport(ctx, input, toMini);
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
}

function createMiniProjector(map: MercuryMapData, width: number, height: number): (col: number, row: number) => MinimapPoint {
  const totalSpan = Math.max(1, map.gridCols + map.gridRows - 2);
  const miniHalfW = width / totalSpan;
  const miniHalfH = height / totalSpan;
  const cx = width / 2;
  return (col: number, row: number): MinimapPoint => ({
    x: cx + (col - row) * miniHalfW,
    y: (col + row) * miniHalfH,
  });
}

function drawTerrain(
  ctx: CanvasRenderingContext2D,
  map: MercuryMapData,
  width: number,
  height: number,
  toMini: (col: number, row: number) => MinimapPoint
): void {
  const rowRgb = buildMinimapRowTerrainColors(map);
  const craterSet = buildMinimapCraterSet(map);
  const craterRgb = MINIMAP_TERRAIN_RGB['crater'] as MinimapRgb;
  const imageData = ctx.createImageData(width, height);
  const data = imageData.data;

  for (let row = 0; row < map.gridRows; row++) {
    for (let col = 0; col < map.gridCols; col++) {
      const [r, g, b] = craterSet.has(`${col},${row}`) ? craterRgb : rowRgb[row];
      const { x, y } = toMini(col, row);
      const px = Math.round(x);
      const py = Math.round(y);
      if (px < 0 || px >= width || py < 0 || py >= height) continue;
      const idx = (py * width + px) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(imageData, 0, 0);
}

function drawNoBuildZones(
  ctx: CanvasRenderingContext2D,
  map: MercuryMapData,
  width: number,
  height: number,
  toMini: (col: number, row: number) => MinimapPoint
): void {
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#c85a5a';
  for (const zone of map.noBuildZones ?? []) {
    for (let c = zone.colMin; c <= zone.colMax; c++) {
      for (let r = zone.rowMin; r <= zone.rowMax; r++) {
        const { x, y } = toMini(c, r);
        const px = Math.round(x);
        const py = Math.round(y);
        if (px >= 0 && px < width && py >= 0 && py < height) ctx.fillRect(px, py, 1, 1);
      }
    }
  }
  ctx.globalAlpha = 1;
}

function drawSlots(ctx: CanvasRenderingContext2D, map: MercuryMapData, toMini: (col: number, row: number) => MinimapPoint): void {
  ctx.globalAlpha = 0.9;
  for (const slot of map.slots) {
    ctx.fillStyle = minimapSlotTint(slot.slotType);
    const { x, y } = toMini(slot.col, slot.row);
    ctx.fillRect(Math.round(x), Math.round(y), 2, 1);
  }
  ctx.globalAlpha = 1;
}

function drawBuildings(
  ctx: CanvasRenderingContext2D,
  buildings: readonly PlacedBuilding[],
  toMini: (col: number, row: number) => MinimapPoint
): void {
  ctx.fillStyle = '#f5f5f5';
  for (const building of buildings) {
    const { x, y } = toMini(building.col, building.row);
    ctx.fillRect(Math.round(x), Math.round(y), 3, 2);
  }
}

function drawZonesOrViewport(
  ctx: CanvasRenderingContext2D,
  input: MinimapRenderInput,
  toMini: (col: number, row: number) => MinimapPoint
): void {
  if (input.highlightZones) {
    drawZoneOutlines(ctx, input.map, input.hoveredZoneId, toMini);
    return;
  }
  if (input.viewport) drawViewport(ctx, input.viewport, toMini);
}

function drawZoneOutlines(
  ctx: CanvasRenderingContext2D,
  map: MercuryMapData,
  hoveredId: string | null,
  toMini: (col: number, row: number) => MinimapPoint
): void {
  for (const zone of map.startingZones) {
    const { colMin, colMax, rowMin, rowMax } = zone.seedArea;
    const points = [toMini(colMin, rowMin), toMini(colMax, rowMin), toMini(colMax, rowMax), toMini(colMin, rowMax)];
    if (zone.id === hoveredId) fillPolygon(ctx, points, '#e8a030', 0.22);
    ctx.strokeStyle = zone.id === hoveredId ? 'rgba(232, 160, 48, 1.0)' : 'rgba(232, 160, 48, 0.7)';
    ctx.lineWidth = zone.id === hoveredId ? 1.5 : 1;
    strokePolygon(ctx, points);
  }
}

function drawViewport(
  ctx: CanvasRenderingContext2D,
  viewport: MinimapViewportRect,
  toMini: (col: number, row: number) => MinimapPoint
): void {
  const { col, row, cols, rows } = viewport;
  const points = [toMini(col, row), toMini(col + cols, row), toMini(col + cols, row + rows), toMini(col, row + rows)];
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 1.2;
  strokePolygon(ctx, points);
}

function fillPolygon(ctx: CanvasRenderingContext2D, points: readonly MinimapPoint[], fillStyle: string, alpha: number): void {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = fillStyle;
  tracePolygon(ctx, points);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function strokePolygon(ctx: CanvasRenderingContext2D, points: readonly MinimapPoint[]): void {
  tracePolygon(ctx, points);
  ctx.stroke();
}

function tracePolygon(ctx: CanvasRenderingContext2D, points: readonly MinimapPoint[]): void {
  const [first, ...rest] = points;
  if (!first) return;
  ctx.beginPath();
  ctx.moveTo(first.x, first.y);
  for (const point of rest) ctx.lineTo(point.x, point.y);
  ctx.closePath();
}
