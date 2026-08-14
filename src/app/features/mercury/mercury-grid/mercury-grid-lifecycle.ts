import { BACKDROP_KEY } from './mercury-grid.config';
import { BUILDING_SPRITES_KEY, BUILDING_SPRITES_PATH } from './mercury-building-sprites';
import type { MercuryGridDataService } from './mercury-grid-data.service';
import {
  addMercuryGridCanvasListeners,
  createMercuryGridResizeObserver,
  removeMercuryGridCanvasListeners,
  syncMercuryGridCanvasSize,
  type MercuryGridCanvasHandlers,
} from './mercury-grid-canvas';

export interface MercuryGridCanvasSetup {
  readonly ctx: CanvasRenderingContext2D;
  readonly resizeObserver: ResizeObserver;
  readonly initialSize: { width: number; height: number } | null;
}

export function initialiseMercuryGridCanvas(
  canvas: HTMLCanvasElement,
  handlers: MercuryGridCanvasHandlers,
  gridData: MercuryGridDataService,
  imageCache: Map<string, HTMLImageElement>,
  onResize: (size: { width: number; height: number }) => void
): MercuryGridCanvasSetup {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Mercury grid canvas 2D context unavailable.');
  gridData.initialiseCaches();
  const backdropImage = new Image();
  backdropImage.src = '/assets/ai/png/mercury/mercury-surface.png';
  imageCache.set(BACKDROP_KEY, backdropImage);
  const buildingSprites = new Image();
  buildingSprites.src = BUILDING_SPRITES_PATH;
  imageCache.set(BUILDING_SPRITES_KEY, buildingSprites);
  const resizeObserver = createMercuryGridResizeObserver(canvas, onResize);
  const initialSize = syncMercuryGridCanvasSize(canvas);
  addMercuryGridCanvasListeners(canvas, handlers);
  return { ctx, resizeObserver, initialSize };
}

export function destroyMercuryGridCanvas(
  canvas: HTMLCanvasElement | undefined,
  handlers: MercuryGridCanvasHandlers,
  gridData: MercuryGridDataService,
  imageCache: Map<string, HTMLImageElement>
): void {
  if (canvas) removeMercuryGridCanvasListeners(canvas, handlers);
  gridData.clearCaches();
  imageCache.delete(BACKDROP_KEY);
  imageCache.delete(BUILDING_SPRITES_KEY);
  imageCache.clear();
}
