import type { MercuryGridDataService } from './mercury-grid-data.service';
import type { MercuryGridCanvasHandlers } from './mercury-grid-canvas';
import type { MercuryGridViewport } from './mercury-grid-viewport';
import { destroyMercuryGridCanvas, initialiseMercuryGridCanvas } from './mercury-grid-lifecycle';

export interface MercuryGridRuntimeParams {
  readonly gridData: MercuryGridDataService;
  readonly handlers: MercuryGridCanvasHandlers;
  readonly imageCache: Map<string, HTMLImageElement>;
  readonly viewport: MercuryGridViewport;
  readonly renderFrame: (ctx: CanvasRenderingContext2D, timestamp: number) => void;
}

export class MercuryGridRuntime {
  private ctx: CanvasRenderingContext2D | null = null;
  private rafId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;

  constructor(private readonly params: MercuryGridRuntimeParams) {}

  init(canvas: HTMLCanvasElement): void {
    const setup = initialiseMercuryGridCanvas(
      canvas,
      this.params.handlers,
      this.params.gridData,
      this.params.imageCache,
      ({ width, height }) => this.handleResize(width, height),
    );
    this.ctx = setup.ctx;
    this.resizeObserver = setup.resizeObserver;
    if (setup.initialSize) {
      this.params.viewport.setSize(setup.initialSize.width, setup.initialSize.height);
      this.start();
    }
    this.params.viewport.resetPan();
  }

  destroy(canvas: HTMLCanvasElement | undefined): void {
    this.stop();
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.ctx = null;
    destroyMercuryGridCanvas(canvas, this.params.handlers, this.params.gridData, this.params.imageCache);
  }

  private renderLoop(timestamp = 0): void {
    if (this.ctx) this.params.renderFrame(this.ctx, timestamp);
    this.rafId = requestAnimationFrame((ts) => this.renderLoop(ts));
  }

  private handleResize(width: number, height: number): void {
    this.params.viewport.setSize(width, height);
    if (width > 0 && height > 0) this.start();
    else this.stop();
  }

  private start(): void {
    if (this.rafId !== null) return;
    this.rafId = requestAnimationFrame((timestamp) => this.renderLoop(timestamp));
  }

  private stop(): void {
    if (this.rafId === null) return;
    cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }
}
