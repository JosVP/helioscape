import { computed, signal } from '@angular/core';
import type { ResearchPixelPoint } from '@app/core/models';
import { zoomForBounds } from './research-map-geometry';
import type { ResearchMapBounds, ResearchViewportSize } from './research-map-geometry';

const READING_ZOOM = 0.82;

export class ResearchMapCamera {
  readonly pan = signal<ResearchPixelPoint>({ x: 0, y: 0 });
  private readonly zoom = signal(READING_ZOOM);
  readonly scale = this.zoom.asReadonly();
  readonly zoomPercent = computed(() => Math.round(this.zoom() * 100));
  readonly transform = computed(() => {
    const { x, y } = this.pan();
    return `translate3d(${x}px, ${y}px, 0) scale(${this.zoom()})`;
  });
  private size: ResearchViewportSize = { width: 0, height: 0 };

  resize(size: ResearchViewportSize): void {
    this.pan.update(({ x, y }) => ({
      x: x + (size.width - this.size.width) / 2,
      y: y + (size.height - this.size.height) / 2,
    }));
    this.size = size;
  }

  focus(point: ResearchPixelPoint, resetZoom: boolean): void {
    this.center(point, resetZoom ? READING_ZOOM : Math.max(READING_ZOOM, this.zoom()));
  }

  frame(bounds: ResearchMapBounds): void {
    this.center({ x: bounds.minX + bounds.width / 2, y: bounds.minY + bounds.height / 2 },
      zoomForBounds(bounds, this.size));
  }

  adjustZoom(delta: number, mapBounds: ResearchMapBounds): void {
    const zoom = this.zoom();
    const { x, y } = this.pan();
    const minimum = Math.min(zoom, 0.5, zoomForBounds(mapBounds, this.size));
    this.center({ x: (this.size.width / 2 - x) / zoom, y: (this.size.height / 2 - y) / zoom },
      Math.min(1.2, Math.max(minimum, zoom + delta)));
  }

  private center(point: ResearchPixelPoint, zoom: number): void {
    this.zoom.set(zoom);
    this.pan.set({ x: this.size.width / 2 - point.x * zoom, y: this.size.height / 2 - point.y * zoom });
  }
}
