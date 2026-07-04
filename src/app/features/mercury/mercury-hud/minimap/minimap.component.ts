import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  effect,
  inject,
  input,
  output,
  untracked,
} from '@angular/core';
import type { MercuryMapData } from '@app/core/services/data.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';

interface ViewportRect {
  col: number;
  row: number;
  cols: number;
  rows: number;
}

interface MinimapViewportRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

@Component({
  selector: 'app-mercury-minimap',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './minimap.component.html',
  styleUrl: './minimap.component.scss',
})
export class MercuryMinimapComponent implements AfterViewInit, OnDestroy {
  @ViewChild('minimapCanvas')
  private readonly canvasRef!: ElementRef<HTMLCanvasElement>;

  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);

  readonly viewportRect = input<ViewportRect | null>(null);
  readonly highlightZones = input(false);
  readonly centreOnTile = output<{ col: number; row: number }>();

  readonly map = computed(() => this.data.getMercuryMapData());

  private ctx: CanvasRenderingContext2D | null = null;
  private rafId = 0;
  private dirty = false;

  private readonly onClickBound = this.onClick.bind(this);

  constructor() {
    effect(() => {
      this.gameState.mercuryBuildings();
      this.viewportRect();
      this.highlightZones();
      untracked(() => this.scheduleRedraw());
    });
  }

  ngAfterViewInit(): void {
    const canvas = this.canvasRef.nativeElement;
    this.ctx = canvas.getContext('2d');
    canvas.addEventListener('click', this.onClickBound);
    this.scheduleRedraw();
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.rafId);
    this.rafId = 0;
    this.canvasRef?.nativeElement?.removeEventListener('click', this.onClickBound);
  }

  private scheduleRedraw(): void {
    this.dirty = true;
    if (this.rafId !== 0) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = 0;
      if (!this.dirty) return;
      this.dirty = false;
      this.draw();
    });
  }

  private computeViewportRect(
    viewport: ViewportRect,
    map: MercuryMapData,
    width: number,
    height: number,
  ): MinimapViewportRect {
    const totalSpan = Math.max(1, map.gridCols + map.gridRows - 2);

    const centerCol = viewport.col + viewport.cols / 2;
    const centerRow = viewport.row + viewport.rows / 2;

    // Convert grid axes to screen-consistent minimap axes so pan right/down
    // moves the minimap indicator right/down instead of diagonally drifting.
    const isoX = centerCol - centerRow;
    const isoY = centerCol + centerRow;

    const normalizedX = (isoX + (map.gridRows - 1)) / totalSpan;
    const normalizedY = isoY / totalSpan;

    const viewportSpan = viewport.cols + viewport.rows;
    const rectWidth = Math.max(1, (viewportSpan / totalSpan) * width);
    const rectHeight = Math.max(1, (viewportSpan / totalSpan) * height);

    const x = Math.max(0, Math.min(width - rectWidth, normalizedX * width - rectWidth / 2));
    const y = Math.max(0, Math.min(height - rectHeight, normalizedY * height - rectHeight / 2));

    return {
      x,
      y,
      width: rectWidth,
      height: rectHeight,
    };
  }

  private draw(): void {
    const canvas = this.canvasRef?.nativeElement;
    const ctx = this.ctx;
    const map = this.map();
    if (!canvas || !ctx || !map) return;

    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#131418';
    ctx.fillRect(0, 0, w, h);

    const sx = w / map.gridCols;
    const sy = h / map.gridRows;

    for (const terrain of map.terrainRules) {
      let fill = '#c4a46b';
      if (terrain.type === 'polar') fill = '#5a7a9a';
      if (terrain.type === 'crater_rim') fill = '#9a8870';
      if (terrain.type === 'crater') fill = '#2a3550';
      ctx.fillStyle = fill;
      const y = terrain.rowMin * sy;
      const height = (terrain.rowMax - terrain.rowMin + 1) * sy;
      ctx.fillRect(0, y, w, height);
    }

    for (const crater of map.craterOverrides) {
      ctx.fillStyle = '#2a3550';
      ctx.fillRect(
        crater.colMin * sx,
        crater.rowMin * sy,
        (crater.colMax - crater.colMin + 1) * sx,
        (crater.rowMax - crater.rowMin + 1) * sy,
      );
    }

    for (const zone of map.noBuildZones ?? []) {
      ctx.fillStyle = 'rgba(200, 90, 90, 0.35)';
      ctx.fillRect(
        zone.colMin * sx,
        zone.rowMin * sy,
        (zone.colMax - zone.colMin + 1) * sx,
        (zone.rowMax - zone.rowMin + 1) * sy,
      );
    }

    ctx.globalAlpha = 0.8;
    for (const slot of map.slots) {
      let tint = '#9ca3af';
      if (slot.slotType === 'mining_location') tint = '#ffcc44';
      if (slot.slotType === 'refinery') tint = '#88bbff';
      if (slot.slotType === 'mass_driver') tint = '#ff8844';
      if (slot.slotType === 'fusion_reactor') tint = '#cc44ff';
      ctx.fillStyle = tint;
      ctx.fillRect(slot.col * sx, slot.row * sy, Math.max(1.5, sx), Math.max(1.5, sy));
    }
    ctx.globalAlpha = 1;

    for (const building of this.gameState.mercuryBuildings()) {
      ctx.fillStyle = '#f5f5f5';
      ctx.fillRect(building.col * sx, building.row * sy, Math.max(2, sx * 2), Math.max(2, sy * 2));
    }

    if (this.highlightZones()) {
      for (const zone of map.startingZones) {
        ctx.strokeStyle = 'rgba(232, 160, 48, 0.9)';
        ctx.lineWidth = 1;
        ctx.strokeRect(
          zone.seedArea.colMin * sx,
          zone.seedArea.rowMin * sy,
          (zone.seedArea.colMax - zone.seedArea.colMin + 1) * sx,
          (zone.seedArea.rowMax - zone.seedArea.rowMin + 1) * sy,
        );
      }
    } else {
      const viewport = this.viewportRect();
      if (viewport) {
        const viewportRect = this.computeViewportRect(viewport, map, w, h);
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(
          viewportRect.x,
          viewportRect.y,
          viewportRect.width,
          viewportRect.height,
        );
      }
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
  }

  private onClick(event: MouseEvent): void {
    const canvas = this.canvasRef?.nativeElement;
    const map = this.map();
    if (!canvas || !map) return;

    const rect = canvas.getBoundingClientRect();
    const localX = event.clientX - rect.left;
    const localY = event.clientY - rect.top;

    const col = Math.max(0, Math.min(map.gridCols - 1, Math.floor((localX / rect.width) * map.gridCols)));
    const row = Math.max(0, Math.min(map.gridRows - 1, Math.floor((localY / rect.height) * map.gridRows)));

    this.centreOnTile.emit({ col, row });
  }
}
