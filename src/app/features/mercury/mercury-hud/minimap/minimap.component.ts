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
  signal,
  untracked,
} from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';

interface ViewportRect {
  col: number;
  row: number;
  cols: number;
  rows: number;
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
  readonly sizeVariant = input<'hud' | 'zone-select'>('hud');
  readonly centreOnTile = output<{ col: number; row: number }>();
  readonly zoneHovered = output<string | null>();
  readonly zoneClicked = output<string>();

  readonly map = computed(() => this.data.getMercuryMapData());

  private ctx: CanvasRenderingContext2D | null = null;
  private rafId = 0;
  private dirty = false;

  /** Internal: which zone is under the pointer in highlightZones mode (triggers redraw). */
  private readonly _hoveredZoneId = signal<string | null>(null);

  private readonly onClickBound = this.onClick.bind(this);
  private readonly onMouseMoveBound = this.onMouseMove.bind(this);
  private readonly onMouseLeaveBound = this.onMouseLeave.bind(this);

  constructor() {
    effect(() => {
      this.gameState.mercuryBuildings();
      this.viewportRect();
      this.highlightZones();
      this.sizeVariant();
      this._hoveredZoneId();
      untracked(() => this.scheduleRedraw());
    });
  }

  ngAfterViewInit(): void {
    const canvas = this.canvasRef.nativeElement;
    this.ctx = canvas.getContext('2d');
    canvas.addEventListener('click', this.onClickBound);
    canvas.addEventListener('mousemove', this.onMouseMoveBound);
    canvas.addEventListener('mouseleave', this.onMouseLeaveBound);
    this.scheduleRedraw();
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.rafId);
    this.rafId = 0;
    this.canvasRef?.nativeElement?.removeEventListener('click', this.onClickBound);
    this.canvasRef?.nativeElement?.removeEventListener('mousemove', this.onMouseMoveBound);
    this.canvasRef?.nativeElement?.removeEventListener('mouseleave', this.onMouseLeaveBound);
  }

  /** Convert canvas pixel (cx-relative) → grid tile using isometric inverse. */
  private canvasPixelToTile(x: number, y: number): { col: number; row: number } | null {
    const canvas = this.canvasRef?.nativeElement;
    const map = this.map();
    if (!canvas || !map) return null;
    const totalSpan = Math.max(1, map.gridCols + map.gridRows - 2);
    const miniHalfW = canvas.width / totalSpan;
    const miniHalfH = canvas.height / totalSpan;
    const cx = canvas.width / 2;
    const col = Math.max(0, Math.min(map.gridCols - 1,
      Math.round(((x - cx) / miniHalfW + y / miniHalfH) / 2)));
    const row = Math.max(0, Math.min(map.gridRows - 1,
      Math.round((y / miniHalfH - (x - cx) / miniHalfW) / 2)));
    return { col, row };
  }

  private getZoneAtPixel(x: number, y: number): string | null {
    const map = this.map();
    if (!map) return null;
    const tile = this.canvasPixelToTile(x, y);
    if (!tile) return null;
    const { col, row } = tile;
    for (const zone of map.startingZones) {
      const { colMin, colMax, rowMin, rowMax } = zone.seedArea;
      if (col >= colMin && col <= colMax && row >= rowMin && row <= rowMax) {
        return zone.id;
      }
    }
    return null;
  }

  private onMouseMove(event: MouseEvent): void {
    if (!this.highlightZones()) return;
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? canvas.width / rect.width : 1;
    const scaleY = rect.height > 0 ? canvas.height / rect.height : 1;
    const localX = (event.clientX - rect.left) * scaleX;
    const localY = (event.clientY - rect.top) * scaleY;

    const zoneId = this.getZoneAtPixel(localX, localY);
    this._hoveredZoneId.set(zoneId);
    this.zoneHovered.emit(zoneId);
    canvas.style.cursor = zoneId ? 'pointer' : 'default';
  }

  private onMouseLeave(): void {
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas) return;
    if (this.highlightZones()) {
      this._hoveredZoneId.set(null);
      this.zoneHovered.emit(null);
    }
    canvas.style.cursor = 'default';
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

    // ── Isometric scale ──────────────────────────────────────────────────────
    // The full isometric diamond spans (gridCols + gridRows - 2) half-tile
    // units in both x and y directions. Fitting it to the canvas gives:
    //   miniHalfW = canvasWidth  / totalSpan
    //   miniHalfH = canvasHeight / totalSpan  (= miniHalfW/2 for a 2:1 canvas)
    const totalSpan = Math.max(1, map.gridCols + map.gridRows - 2);
    const miniHalfW = w / totalSpan;
    const miniHalfH = h / totalSpan;
    const cx = w / 2;

    const toMini = (col: number, row: number): { x: number; y: number } => ({
      x: cx + (col - row) * miniHalfW,
      y: (col + row) * miniHalfH,
    });

    // ── Terrain – rendered via ImageData for performance ─────────────────────
    type RGB = [number, number, number];
    const TERRAIN_RGB: Record<string, RGB> = {
      polar:      [90, 122, 154],
      flat:       [196, 164, 107],
      crater_rim: [154, 136, 112],
      crater:     [42, 53, 80],
    };

    // Pre-compute per-row terrain colour
    const rowRgb: RGB[] = new Array<RGB>(map.gridRows);
    const flatRgb = TERRAIN_RGB['flat'] as RGB;
    rowRgb.fill(flatRgb);
    for (const rule of map.terrainRules) {
      const rgb = TERRAIN_RGB[rule.type] ?? flatRgb;
      for (let r = rule.rowMin; r <= Math.min(rule.rowMax, map.gridRows - 1); r++) {
        rowRgb[r] = rgb;
      }
    }

    // Crater override set
    const craterSet = new Set<string>();
    const craterRgb = TERRAIN_RGB['crater'] as RGB;
    for (const ov of map.craterOverrides) {
      for (let c = ov.colMin; c <= ov.colMax; c++) {
        for (let r = ov.rowMin; r <= ov.rowMax; r++) {
          craterSet.add(`${c},${r}`);
        }
      }
    }

    const imageData = ctx.createImageData(w, h);
    const data = imageData.data;
    for (let row = 0; row < map.gridRows; row++) {
      for (let col = 0; col < map.gridCols; col++) {
        const [r, g, b] = craterSet.has(`${col},${row}`) ? craterRgb : rowRgb[row];
        const { x, y } = toMini(col, row);
        const px = Math.round(x);
        const py = Math.round(y);
        if (px >= 0 && px < w && py >= 0 && py < h) {
          const idx = (py * w + px) * 4;
          data[idx] = r; data[idx + 1] = g; data[idx + 2] = b; data[idx + 3] = 255;
        }
      }
    }
    ctx.putImageData(imageData, 0, 0);

    // ── No-build zones ───────────────────────────────────────────────────────
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#c85a5a';
    for (const zone of map.noBuildZones ?? []) {
      for (let c = zone.colMin; c <= zone.colMax; c++) {
        for (let r = zone.rowMin; r <= zone.rowMax; r++) {
          const { x, y } = toMini(c, r);
          const px = Math.round(x);
          const py = Math.round(y);
          if (px >= 0 && px < w && py >= 0 && py < h) {
            ctx.fillRect(px, py, 1, 1);
          }
        }
      }
    }
    ctx.globalAlpha = 1;

    // ── Slot tints ───────────────────────────────────────────────────────────
    ctx.globalAlpha = 0.9;
    for (const slot of map.slots) {
      let tint = '#9ca3af';
      if (slot.slotType === 'mining_location') tint = '#ffcc44';
      if (slot.slotType === 'refinery')        tint = '#88bbff';
      if (slot.slotType === 'mass_driver')     tint = '#ff8844';
      if (slot.slotType === 'fusion_reactor')  tint = '#cc44ff';
      ctx.fillStyle = tint;
      const { x, y } = toMini(slot.col, slot.row);
      ctx.fillRect(Math.round(x), Math.round(y), 2, 1);
    }
    ctx.globalAlpha = 1;

    // ── Placed buildings ─────────────────────────────────────────────────────
    ctx.fillStyle = '#f5f5f5';
    for (const building of this.gameState.mercuryBuildings()) {
      const { x, y } = toMini(building.col, building.row);
      ctx.fillRect(Math.round(x), Math.round(y), 3, 2);
    }

    // ── Zone outlines / viewport indicator ───────────────────────────────────
    if (this.highlightZones()) {
      const hoveredId = this._hoveredZoneId();
      for (const zone of map.startingZones) {
        const { colMin, colMax, rowMin, rowMax } = zone.seedArea;
        const tl = toMini(colMin, rowMin);
        const tr = toMini(colMax, rowMin);
        const br = toMini(colMax, rowMax);
        const bl = toMini(colMin, rowMax);

        if (zone.id === hoveredId) {
          ctx.globalAlpha = 0.22;
          ctx.fillStyle = '#e8a030';
          ctx.beginPath();
          ctx.moveTo(tl.x, tl.y);
          ctx.lineTo(tr.x, tr.y);
          ctx.lineTo(br.x, br.y);
          ctx.lineTo(bl.x, bl.y);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        ctx.strokeStyle = zone.id === hoveredId
          ? 'rgba(232, 160, 48, 1.0)'
          : 'rgba(232, 160, 48, 0.7)';
        ctx.lineWidth = zone.id === hoveredId ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(tl.x, tl.y);
        ctx.lineTo(tr.x, tr.y);
        ctx.lineTo(br.x, br.y);
        ctx.lineTo(bl.x, bl.y);
        ctx.closePath();
        ctx.stroke();
      }
    } else {
      const viewport = this.viewportRect();
      if (viewport) {
        const { col, row, cols, rows } = viewport;
        const tl = toMini(col,        row);
        const tr = toMini(col + cols,  row);
        const br = toMini(col + cols,  row + rows);
        const bl = toMini(col,         row + rows);
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(tl.x, tl.y);
        ctx.lineTo(tr.x, tr.y);
        ctx.lineTo(br.x, br.y);
        ctx.lineTo(bl.x, bl.y);
        ctx.closePath();
        ctx.stroke();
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
    const scaleX = rect.width > 0 ? canvas.width / rect.width : 1;
    const scaleY = rect.height > 0 ? canvas.height / rect.height : 1;
    const localX = (event.clientX - rect.left) * scaleX;
    const localY = (event.clientY - rect.top) * scaleY;

    if (this.highlightZones()) {
      const zoneId = this.getZoneAtPixel(localX, localY);
      if (zoneId) {
        this.zoneClicked.emit(zoneId);
      }
      return;
    }

    // Isometric inverse: canvas pixel → grid tile for HUD mode centreOnTile
    const tile = this.canvasPixelToTile(localX, localY);
    if (tile) {
      this.centreOnTile.emit({ col: tile.col, row: tile.row });
    }
  }
}
