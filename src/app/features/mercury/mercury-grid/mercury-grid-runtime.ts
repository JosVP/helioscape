import { DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { EventBusService } from '@app/core/services/event-bus.service';
import type { MercuryGridDataService } from './mercury-grid-data.service';
import type { MercuryGridCanvasHandlers } from './mercury-grid-canvas';
import type { MercuryGridViewport } from './mercury-grid-viewport';
import { destroyMercuryGridCanvas, initialiseMercuryGridCanvas } from './mercury-grid-lifecycle';

export interface MercuryGridRuntimeParams {
  readonly destroyRef: DestroyRef;
  readonly eventBus: EventBusService;
  readonly gridData: MercuryGridDataService;
  readonly handlers: MercuryGridCanvasHandlers;
  readonly imageCache: Map<string, HTMLImageElement>;
  readonly viewport: MercuryGridViewport;
  readonly renderFrame: (ctx: CanvasRenderingContext2D, timestamp: number) => void;
}

export class MercuryGridRuntime {
  private ctx: CanvasRenderingContext2D | null = null;
  private rafId = 0;
  private resizeObserver: ResizeObserver | null = null;

  constructor(private readonly params: MercuryGridRuntimeParams) {}

  init(canvas: HTMLCanvasElement): void {
    const setup = initialiseMercuryGridCanvas(
      canvas,
      this.params.handlers,
      this.params.gridData,
      this.params.imageCache,
      ({ width, height }) => this.params.viewport.setSize(width, height),
    );
    this.ctx = setup.ctx;
    this.resizeObserver = setup.resizeObserver;
    if (setup.initialSize) {
      this.params.viewport.setSize(setup.initialSize.width, setup.initialSize.height);
    }
    this.params.viewport.resetPan();
    this.params.eventBus.mercuryBuildCompleted$
      .pipe(takeUntilDestroyed(this.params.destroyRef))
      .subscribe(() => undefined);
    this.rafId = requestAnimationFrame(() => this.renderLoop());
  }

  destroy(canvas: HTMLCanvasElement | undefined): void {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.ctx = null;
    destroyMercuryGridCanvas(canvas, this.params.handlers, this.params.gridData, this.params.imageCache);
  }

  private renderLoop(timestamp = 0): void {
    if (this.ctx) this.params.renderFrame(this.ctx, timestamp);
    this.rafId = requestAnimationFrame((ts) => this.renderLoop(ts));
  }
}
