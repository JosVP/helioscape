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
import { readMercuryCanvasPalette, type MercuryCanvasPalette } from '../../mercury-canvas-style-config';
import {
  canvasPixelToMinimapTile,
  drawMercuryMinimap,
  getMinimapZoneAtTile,
  type MinimapViewportRect,
} from './minimap-renderer';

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

  readonly viewportRect = input<MinimapViewportRect | null>(null);
  readonly highlightZones = input(false);
  readonly sizeVariant = input<'hud' | 'zone-select'>('hud');
  readonly externalHoveredZoneId = input<string | null>(null);
  readonly centreOnTile = output<{ col: number; row: number }>();
  readonly zoneHovered = output<string | null>();
  readonly zoneClicked = output<string>();

  readonly map = computed(() => this.data.getMercuryMapData());

  private ctx: CanvasRenderingContext2D | null = null;
  private palette: MercuryCanvasPalette | null = null;
  private rafId = 0;
  private dirty = false;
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
      this.externalHoveredZoneId();
      untracked(() => this.scheduleRedraw());
    });
  }

  ngAfterViewInit(): void {
    this.palette = readMercuryCanvasPalette(getComputedStyle(document.documentElement));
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

  private canvasPixelToTile(x: number, y: number): { col: number; row: number } | null {
    const canvas = this.canvasRef?.nativeElement;
    const map = this.map();
    return canvas && map ? canvasPixelToMinimapTile(map, canvas, x, y) : null;
  }

  private getZoneAtPixel(x: number, y: number): string | null {
    const map = this.map();
    const tile = this.canvasPixelToTile(x, y);
    return map && tile ? getMinimapZoneAtTile(map, tile.col, tile.row) : null;
  }

  private onMouseMove(event: MouseEvent): void {
    if (!this.highlightZones()) return;
    const point = this.localCanvasPoint(event);
    if (!point) return;

    const zoneId = this.getZoneAtPixel(point.x, point.y);
    this._hoveredZoneId.set(zoneId);
    this.zoneHovered.emit(zoneId);
    point.canvas.style.cursor = zoneId ? 'pointer' : 'default';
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
    const palette = this.palette;
    if (!canvas || !ctx || !map || !palette) return;
    drawMercuryMinimap({
      ctx,
      palette,
      canvas,
      map,
      buildings: this.gameState.mercuryBuildings(),
      highlightZones: this.highlightZones(),
      hoveredZoneId: this._hoveredZoneId() ?? this.externalHoveredZoneId(),
      viewport: this.viewportRect(),
    });
  }

  private onClick(event: MouseEvent): void {
    const point = this.localCanvasPoint(event);
    if (!point || !this.map()) return;

    if (this.highlightZones()) {
      const zoneId = this.getZoneAtPixel(point.x, point.y);
      if (zoneId) this.zoneClicked.emit(zoneId);
      return;
    }

    const tile = this.canvasPixelToTile(point.x, point.y);
    if (tile) this.centreOnTile.emit(tile);
  }

  private localCanvasPoint(event: MouseEvent): { canvas: HTMLCanvasElement; x: number; y: number } | null {
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? canvas.width / rect.width : 1;
    const scaleY = rect.height > 0 ? canvas.height / rect.height : 1;
    return {
      canvas,
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }
}
