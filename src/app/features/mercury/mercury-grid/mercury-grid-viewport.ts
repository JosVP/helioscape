import {
  applyEdgeScrollToPan,
  centerPanOnTile,
  clampPanToViewport,
  computeViewportRect,
} from './mercury-grid-camera';
import { VIEW_TOP_Y, type GridViewportRect } from './mercury-grid.config';

export class MercuryGridViewport {
  viewW = 0;
  viewH = 0;
  panX = 0;
  panY = -VIEW_TOP_Y;
  edgeScrollX = -Infinity;
  edgeScrollY = -Infinity;

  setSize(width: number, height: number): void {
    this.viewW = width;
    this.viewH = height;
    this.clampPan();
  }

  resetPan(): void {
    this.panX = 0;
    this.panY = -VIEW_TOP_Y;
    this.clampPan();
  }

  setEdgeScroll(x: number, y: number): void {
    this.edgeScrollX = x;
    this.edgeScrollY = y;
  }

  clearEdgeScroll(): void {
    this.edgeScrollX = -Infinity;
    this.edgeScrollY = -Infinity;
  }

  centerOnTile(col: number, row: number): void {
    const centered = centerPanOnTile(col, row, this.viewW, this.viewH);
    this.panX = centered.panX;
    this.panY = centered.panY;
    this.clampPan();
  }

  applyEdgeScroll(): boolean {
    if (!isFinite(this.edgeScrollX)) return false;
    const next = applyEdgeScrollToPan(
      this.panX,
      this.panY,
      this.edgeScrollX,
      this.edgeScrollY,
      this.viewW,
      this.viewH,
    );
    this.panX = next.panX;
    this.panY = next.panY;
    return next.moved;
  }

  computeViewportRect(): GridViewportRect | null {
    if (this.viewW <= 0 || this.viewH <= 0) return null;
    return computeViewportRect(this.viewW, this.viewH, this.panX, this.panY);
  }

  readonly screenState = (): { viewW: number; panX: number; panY: number } => ({
    viewW: this.viewW,
    panX: this.panX,
    panY: this.panY,
  });

  private clampPan(): void {
    const clamped = clampPanToViewport(this.panX, this.panY, this.viewW, this.viewH);
    this.panX = clamped.panX;
    this.panY = clamped.panY;
  }
}
