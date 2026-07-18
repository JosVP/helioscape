import { BACKDROP_KEY } from './mercury-grid.config';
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
  onResize: (size: { width: number; height: number }) => void,
): MercuryGridCanvasSetup {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Mercury grid canvas 2D context unavailable.');
  gridData.initialiseCaches();
  const backdropImage = new Image();
  backdropImage.src = '/assets/svg/mercury-surface-backdrop.svg';
  imageCache.set(BACKDROP_KEY, backdropImage);
  const resizeObserver = createMercuryGridResizeObserver(canvas, onResize);
  const initialSize = syncMercuryGridCanvasSize(canvas);
  addMercuryGridCanvasListeners(canvas, handlers);
  return { ctx, resizeObserver, initialSize };
}

export function destroyMercuryGridCanvas(
  canvas: HTMLCanvasElement | undefined,
  handlers: MercuryGridCanvasHandlers,
  gridData: MercuryGridDataService,
  imageCache: Map<string, HTMLImageElement>,
): void {
  if (canvas) removeMercuryGridCanvasListeners(canvas, handlers);
  gridData.clearCaches();
  imageCache.delete(BACKDROP_KEY);
  imageCache.clear();
}
