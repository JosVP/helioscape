import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { PlacementReason, PlacedBuilding } from '@app/core/models';
import type { MercuryMiningLocation, MercurySlot } from '@app/core/services/data.service';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import { SettingsService } from '@app/core/services/settings.service';
import {
  HALF_H,
  HALF_W,
  TILE_H,
  TILE_W,
  drawTileDiamond,
  isInBounds,
  sortByDepth,
  toGrid,
  toScreen,
} from '@app/shared/utils/mercury-isometric.utils';

// ---------------------------------------------------------------------------
// Grid constants — 128×128 fully playable game grid.
//
// The camera is clamped to an inner 44-wide × 64-tall zone centred in the
// 128×128 grid. Using fewer columns than rows creates a landscape-friendly
// isometric diamond. Every tile in the full 128×128 grid is a valid build
// target; the outer buffer tiles are simply never reachable by camera scroll.
// ---------------------------------------------------------------------------

const GRID_COLS = 128;
const GRID_ROWS = 128;
const ORIGIN_Y  = 80;

// Inner camera zone: 44 cols × 64 rows, centred in the 128×128 grid.
const VIEW_COLS       = 44;
const VIEW_ROWS       = 64;
const VIEW_COL_OFFSET = (GRID_COLS - VIEW_COLS) / 2;     // = 42
const VIEW_ROW_OFFSET = (GRID_ROWS - VIEW_ROWS) / 2;     // = 32
const VIEW_COL_LAST   = VIEW_COL_OFFSET + VIEW_COLS - 1; // = 85
const VIEW_ROW_LAST   = VIEW_ROW_OFFSET + VIEW_ROWS - 1; // = 95

// Horizontal half-span of the inner zone in draw-space (symmetric).
// Leftmost:  tile (VIEW_COL_OFFSET, VIEW_ROW_LAST)  → dx = (42−95)*32 = −1696 px
// Rightmost: tile (VIEW_COL_LAST,   VIEW_ROW_OFFSET) → dx = (85−32)*32 = +1696 px
const VIEW_HALF_W = (VIEW_COL_LAST - VIEW_ROW_OFFSET) * HALF_W;  // 53 × 32 = 1696 px

// Draw-space Y of the top/bottom vertices of the inner zone.
const VIEW_TOP_Y    = ORIGIN_Y + (VIEW_COL_OFFSET + VIEW_ROW_OFFSET) * HALF_H - HALF_H;  // 1248 px
const VIEW_BOTTOM_Y = ORIGIN_Y + (VIEW_COL_LAST   + VIEW_ROW_LAST)   * HALF_H + HALF_H;  // 2976 px

const RENDER_COLS = GRID_COLS;
const RENDER_ROWS = GRID_ROWS;

/** Default 2×2 footprint used when a building has no footprint defined. */
const DEFAULT_FOOTPRINT: readonly [number, number][] = [[0,0],[1,0],[0,1],[1,1]];

const PLACEMENT_REASON_LABELS: Record<PlacementReason, string> = {
  wrong_slot_type: 'Cannot place here: this slot is not compatible.',
  occupied: 'Cannot place here: another structure occupies part of this footprint.',
  out_of_bounds: 'Cannot place here: the footprint is outside the buildable area.',
  insufficient_materials: 'Cannot place here: insufficient materials.',
  no_build: 'Cannot place here: this tile cannot be built on.',
};

// ---------------------------------------------------------------------------
// Terrain types & colours
// ---------------------------------------------------------------------------

type TerrainType = 'polar' | 'flat' | 'crater_rim' | 'crater';

const TERRAIN_COLORS: Record<TerrainType, { fill: string; stroke: string }> = {
  polar:      { fill: '#5a7a9a', stroke: '#4a6a8a' },
  flat:       { fill: '#c4a46b', stroke: '#b09050' },
  crater_rim: { fill: '#9a8870', stroke: '#8a7860' },
  crater:     { fill: '#2a3550', stroke: '#1a2540' },
};

/** Special-slot overlay tints drawn over reserved tile types. */
const SLOT_TINTS: Partial<Record<string, string>> = {
  mining_location: '#ffcc44',
  refinery:        '#88bbff',
  mass_driver:     '#ff8844',
  fusion_reactor:  '#cc44ff',
};

const BACKDROP_KEY = '__mercury_backdrop';

// Pre-sorted tile list (back → front). Computed once at module load.
interface TilePos { col: number; row: number; }
interface GridViewportRect { col: number; row: number; cols: number; rows: number; }
const ALL_TILES: TilePos[] = sortByDepth(
  Array.from({ length: RENDER_ROWS }, (_, row) =>
    Array.from({ length: RENDER_COLS }, (_, col) => ({ col, row }))
  ).flat(),
);

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

@Component({
  selector: 'app-mercury-grid',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './mercury-grid.component.html',
  styleUrl: './mercury-grid.component.scss',
})
export class MercuryGridComponent implements AfterViewInit, OnDestroy {
  @ViewChild('mercuryCanvas')
  private readonly canvasRef!: ElementRef<HTMLCanvasElement>;

  // ---------------------------------------------------------------------------
  // Inputs / outputs
  // ---------------------------------------------------------------------------

  readonly selectedBuildingId = input<string | null>(null);
  readonly ignorePlacementCost = input<boolean>(false);
  readonly jumpTo = input<{ col: number; row: number } | null>(null);

  /** Emitted on tile click. Includes terrain type and slotId for parent use. */
  readonly tileClicked = output<{
    col: number;
    row: number;
    hasBuilding: boolean;
    terrain: string;
    slotId: string | null;
  }>();

  /** Emitted when the player cancels placement/selection (Escape or right-click). */
  readonly deselect = output<void>();

  // ---------------------------------------------------------------------------
  // Services
  // ---------------------------------------------------------------------------

  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  // Injected to ensure the service is initialised (manages build queue ticks).
  readonly _mercuryBuild = inject(MercuryBuildService);
  private readonly eventBus = inject(EventBusService);
  private readonly debug = inject(DebugService);
  private readonly settings = inject(SettingsService);
  private readonly destroyRef = inject(DestroyRef);

  // ---------------------------------------------------------------------------
  // Canvas internals
  // ---------------------------------------------------------------------------

  private ctx!: CanvasRenderingContext2D;
  private rafId = 0;
  private hoverTile: TilePos | null = null;

  // ---------------------------------------------------------------------------
  // Viewport + pan state (RTS camera)
  // ---------------------------------------------------------------------------

  /** Current viewport pixel dimensions — updated by ResizeObserver. */
  private viewW = 0;
  private viewH = 0;

  /** Pan offset: positive = map content moves right/down. */
  private panX = 0;
  private panY = 0;

  /** Last known mouse viewport-pixel position for edge-scroll detection. */
  private edgeScrollX = -Infinity;
  private edgeScrollY = -Infinity;

  private static readonly EDGE_ZONE  = 100;  // px from edge that activates scroll
  private static readonly EDGE_SPEED = 10;   // px per RAF frame (perceived screen px)
  /** Horizontal scale factor — 1.0 = no compression. Reduce below 1 to compress map width. */
  private static readonly SCALE_X    = 1.0;

  private resizeObserver: ResizeObserver | null = null;

  /** Slot lookup by position key `"${col},${row}"`. Built in ngAfterViewInit. */
  private slotByPos = new Map<string, MercurySlot>();
  /** Mining location lookup by slotId. Built in ngAfterViewInit. */
  private miningBySlotId = new Map<string, MercuryMiningLocation>();

  /** Image cache: buildingId → HTMLImageElement. */
  private readonly imageCache = new Map<string, HTMLImageElement>();
  /** No-build tile cache: "col,row" keys populated from mercury-map.json zones. */
  private readonly noBuildTiles = new Set<string>();
  /** Flash animation: `"${col},${row}"` → timestamp of placement. */
  private readonly freshlyPlaced = new Map<string, number>();

  // Bound event handlers for cleanup.
  private readonly onMouseMoveBound = this.onMouseMove.bind(this);
  private readonly onClickBound = this.onClick.bind(this);
  private readonly onMouseLeaveBound = this.onMouseLeave.bind(this);
  private readonly onKeyDownBound = this.onKeyDown.bind(this);
  private readonly onContextMenuBound = this.onContextMenu.bind(this);

  // ---------------------------------------------------------------------------
  // Template-facing signals
  // ---------------------------------------------------------------------------

  private readonly _hoveredTileInfo = signal<{
    col: number;
    row: number;
    terrain: TerrainType;
    buildingName: string | null;
    slotId: string | null;
  } | null>(null);
  readonly hoveredTileInfo = this._hoveredTileInfo.asReadonly();

  /** Non-null when hovering a mining_location slot. Drives the ore tooltip. */
  private readonly _hoveredMiningLocation = signal<MercuryMiningLocation | null>(null);
  readonly hoveredMiningLocation = this._hoveredMiningLocation.asReadonly();

  /** Mouse position relative to the canvas, used by the ore tooltip. */
  private readonly _mousePosition = signal<{ x: number; y: number } | null>(null);
  readonly mousePosition = this._mousePosition.asReadonly();

  private readonly _announcementText = signal('');
  readonly announcementText = this._announcementText.asReadonly();
  private readonly _viewportRect = signal<GridViewportRect>({ col: 0, row: 0, cols: VIEW_COLS, rows: VIEW_ROWS });
  readonly viewportRect = this._viewportRect.asReadonly();

  readonly canvasAriaLabel = computed(() =>
    this.selectedBuildingId()
      ? 'Mercury surface grid — building placement mode. Use arrow keys to move cursor, Enter to place.'
      : 'Mercury surface grid. Select a building to enter placement mode.',
  );

  constructor() {
    effect(() => {
      const target = this.jumpTo();
      if (!target) return;
      this.centerOnTile(target.col, target.row);
    });
  }

  // ---------------------------------------------------------------------------
  // Lifecycle
  // ---------------------------------------------------------------------------

  ngAfterViewInit(): void {
    const canvas = this.canvasRef.nativeElement;
    this.ctx = canvas.getContext('2d')!;

    // Build slot lookup maps from loaded data.
    const mapData = this.data.getMercuryMapData();
    if (mapData) {
      for (const slot of mapData.slots) {
        this.slotByPos.set(`${slot.col},${slot.row}`, slot);
      }
      for (const mine of mapData.miningLocations) {
        this.miningBySlotId.set(mine.slotId, mine);
      }
    }
    for (const zone of this.data.getMercuryNoBuildZones()) {
      for (let row = zone.rowMin; row <= zone.rowMax; row += 1) {
        for (let col = zone.colMin; col <= zone.colMax; col += 1) {
          this.noBuildTiles.add(`${col},${row}`);
        }
      }
    }

    const backdropImage = new Image();
    backdropImage.src = '/assets/svg/mercury-surface-backdrop.svg';
    this.imageCache.set(BACKDROP_KEY, backdropImage);

    // Resize observer keeps canvas pixel dimensions in sync with CSS display size.
    this.resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          canvas.width = Math.round(width);
          canvas.height = Math.round(height);
          this.viewW = canvas.width;
          this.viewH = canvas.height;
          this.clampPan();
        }
      }
    });
    this.resizeObserver.observe(canvas);

    // Bootstrap from current size immediately (before first ResizeObserver tick).
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      canvas.width = Math.round(rect.width);
      canvas.height = Math.round(rect.height);
      this.viewW = canvas.width;
      this.viewH = canvas.height;
    }

    // Start at the top of the inner zone so polar ice is immediately visible.
    this.panX = 0;
    this.panY = -VIEW_TOP_Y;
    this.clampPan();

    canvas.addEventListener('mousemove', this.onMouseMoveBound);
    canvas.addEventListener('mouseleave', this.onMouseLeaveBound);
    canvas.addEventListener('click', this.onClickBound);
    canvas.addEventListener('keydown', this.onKeyDownBound);
    canvas.addEventListener('contextmenu', this.onContextMenuBound);

    this.eventBus.mercuryBuildCompleted$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => { /* RAF loop handles next frame automatically */ });

    this.rafId = requestAnimationFrame(() => this.renderLoop());
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    const canvas = this.canvasRef?.nativeElement;
    if (canvas) {
      canvas.removeEventListener('mousemove', this.onMouseMoveBound);
      canvas.removeEventListener('mouseleave', this.onMouseLeaveBound);
      canvas.removeEventListener('click', this.onClickBound);
      canvas.removeEventListener('keydown', this.onKeyDownBound);
      canvas.removeEventListener('contextmenu', this.onContextMenuBound);
    }
    this.freshlyPlaced.clear();
    this.noBuildTiles.clear();
    this.imageCache.delete(BACKDROP_KEY);
    this.imageCache.clear();
  }

  // ---------------------------------------------------------------------------
  // RAF render loop
  // ---------------------------------------------------------------------------

  private clampPan(): void {
    // Horizontal: the map is rendered with SCALE_X compression centred on vw/2,
    // so the effective viewport half-width in draw-space is viewW / (2 * SCALE_X).
    const scaleX  = MercuryGridComponent.SCALE_X;
    const maxPanX = Math.max(0, VIEW_HALF_W - this.viewW / (2 * scaleX));
    this.panX = Math.max(-maxPanX, Math.min(maxPanX, this.panX));

    // Vertical: clamp so camera only shows the inner VIEW_SIZE×VIEW_SIZE zone.
    const lo = this.viewH - VIEW_BOTTOM_Y;
    const hi = -VIEW_TOP_Y;
    if (lo >= hi) {
      this.panY = Math.round((lo + hi) / 2);
    } else {
      this.panY = Math.max(lo, Math.min(hi, this.panY));
    }
  }

  // ---------------------------------------------------------------------------
  // Edge-scroll
  // ---------------------------------------------------------------------------

  /**
   * Called every RAF frame. When the mouse is within EDGE_ZONE pixels of a
   * viewport edge the camera drifts toward that edge at EDGE_SPEED px/frame.
   * Does nothing during drag-pan (drag takes priority).
   */
  private applyEdgeScroll(): void {
    if (this.gameState.interactionLocked()) return;
    if (!isFinite(this.edgeScrollX)) return;

    const zone  = MercuryGridComponent.EDGE_ZONE;
    const hSpeed = MercuryGridComponent.EDGE_SPEED * (HALF_W / HALF_H) / MercuryGridComponent.SCALE_X;
    const vSpeed = MercuryGridComponent.EDGE_SPEED;
    let moved = false;

    
    if (this.edgeScrollX < zone)              { this.panX += hSpeed; moved = true; }
    if (this.edgeScrollX > this.viewW - zone) { this.panX -= hSpeed; moved = true; }
    if (this.edgeScrollY < zone)              { this.panY += vSpeed; moved = true; }
    if (this.edgeScrollY > this.viewH - zone) { this.panY -= vSpeed; moved = true; }

    if (moved) {
      this.clampPan();
      // Re-evaluate the hovered tile since the pan changed without a mouse-move event.
      if (isFinite(this.edgeScrollX) && isFinite(this.edgeScrollY)) {
        this.updateHoverFromScreenPos(this.edgeScrollX, this.edgeScrollY);
      }
    }
  }

  private renderLoop(timestamp = 0): void {
    this.applyEdgeScroll();
    this.drawFrame(timestamp);
    this.rafId = requestAnimationFrame((ts) => this.renderLoop(ts));
  }

  private drawFrame(timestamp: number): void {
    const vw = this.viewW;
    const vh = this.viewH;
    if (vw === 0 || vh === 0) return;

    // Read all signals ONCE at the top of the frame — never mid-render.
    const buildings = this.gameState.mercuryBuildings();
    const locked = this.gameState.interactionLocked();
    const selectedId = this.selectedBuildingId();
    const reducedMotion = this.settings.reducedMotion();
    const isDebug = this.debug.debugEnabled();
    this.updateViewportRect();

    if (locked) {
      this.hoverTile = null;
      this._hoveredTileInfo.set(null);
      this._hoveredMiningLocation.set(null);
    }

    // The tile (0,0) top-vertex is always drawn at (vw/2, ORIGIN_Y) in draw-space.
    // ctx.translate(panX, panY) shifts the entire drawn scene, so the screen position
    // of tile (0,0) is (vw/2 + panX, ORIGIN_Y + panY).
    const originX = vw / 2;

    // Fill background before drawing tiles — avoids a transparent/black flash when
    // the canvas is resized between RAF frames.
    this.ctx.fillStyle = '#1a1520';
    this.ctx.fillRect(0, 0, vw, vh);

    // Apply pan translation + horizontal scale centred on vw/2.
    // Screen x of tile (col,row) = vw/2 + SCALE_X*(panX + (col-row)*HALF_W)
    // Screen y of tile (col,row) = panY + ORIGIN_Y + (col+row)*HALF_H  (unchanged)
    this.ctx.save();
    this.ctx.translate(vw / 2, 0);
    this.ctx.scale(MercuryGridComponent.SCALE_X, 1);
    this.ctx.translate(-vw / 2 + this.panX, this.panY);

    this.drawBackdrop(originX);

    // Draw all tiles back→front (includes border tiles that cover viewport corners)
    for (const { col, row } of ALL_TILES) {
      const terrain = this.getTerrainAt(col, row);
      const building = this.buildingAtTile(col, row, buildings);
      this.drawTile(col, row, terrain, building, originX, timestamp, reducedMotion);
    }

    // Draw placement flash overlays
    if (!reducedMotion) {
      for (const [key, flashTime] of this.freshlyPlaced) {
        const elapsed = timestamp - flashTime;
        if (elapsed >= 800) { this.freshlyPlaced.delete(key); continue; }
        const [fc, fr] = key.split(',').map(Number);
        const { x, y } = toScreen(fc, fr, originX, ORIGIN_Y);
        const alpha = (1 - elapsed / 800) * 0.55;
        this.ctx.save();
        this.ctx.globalAlpha = alpha;
        drawTileDiamond(this.ctx, x, y, '#ffffff');
        this.ctx.restore();
      }
    } else {
      this.freshlyPlaced.clear();
    }

    // Workers stub (see TODO.md)
    this.drawWorkers();

    if (!reducedMotion) {
      this.drawConveyors(timestamp, buildings, originX);
    }

    this.drawMinerMarkers(originX);

    if (!reducedMotion) {
      this.drawLaunchAnimations(timestamp, buildings, originX);
    }

    // Hover preview
    if (!locked && selectedId !== null && this.hoverTile !== null) {
      this.drawHoverPreview(this.hoverTile, selectedId, originX, timestamp, reducedMotion);
    }

    if (isDebug) {
      this.drawDebugOverlay(originX, buildings);
    }

    this.ctx.restore();
  }

  private updateViewportRect(): void {
    const vw = this.viewW;
    const vh = this.viewH;
    if (vw <= 0 || vh <= 0) return;

    const originX = vw / 2;
    const scaleX = MercuryGridComponent.SCALE_X;
    const corners = [
      { x: 0, y: 0 },
      { x: vw, y: 0 },
      { x: 0, y: vh },
      { x: vw, y: vh },
    ];

    const tiles = corners.map((c) => {
      const drawX = originX + (c.x - originX) / scaleX;
      const grid = toGrid(drawX - this.panX, c.y - this.panY, originX, ORIGIN_Y);
      return {
        col: Math.max(0, Math.min(GRID_COLS - 1, grid.col)),
        row: Math.max(0, Math.min(GRID_ROWS - 1, grid.row)),
      };
    });

    const minCol = Math.min(...tiles.map((t) => t.col));
    const maxCol = Math.max(...tiles.map((t) => t.col));
    const minRow = Math.min(...tiles.map((t) => t.row));
    const maxRow = Math.max(...tiles.map((t) => t.row));

    const next: GridViewportRect = {
      col: minCol,
      row: minRow,
      cols: maxCol - minCol + 1,
      rows: maxRow - minRow + 1,
    };

    const current = this._viewportRect();
    if (
      current.col !== next.col ||
      current.row !== next.row ||
      current.cols !== next.cols ||
      current.rows !== next.rows
    ) {
      this._viewportRect.set(next);
    }
  }

  private centerOnTile(col: number, row: number): void {
    const vw = this.viewW;
    const vh = this.viewH;
    if (vw <= 0 || vh <= 0) return;

    // X-center tile at screen center; Y-center tile near viewport midpoint.
    this.panX = -((col - row) * HALF_W);
    this.panY = vh / 2 - ORIGIN_Y - (col + row) * HALF_H;
    this.clampPan();
  }

  // ---------------------------------------------------------------------------
  // Terrain resolution
  // ---------------------------------------------------------------------------

  /**
   * Returns the terrain type for a tile.
   * Crater overrides only apply within the 64×64 game grid.
   * For rows outside the game grid (border tiles), the row is clamped to the
   * nearest edge before looking up terrain rules — this naturally extends polar
   * ice bands beyond rows 0 and 63 without needing extra JSON entries.
   */
  private getTerrainAt(col: number, row: number): TerrainType {
    const mapData = this.data.getMercuryMapData();
    if (!mapData) return 'flat';

    // Crater overrides: only valid within the playable game grid.
    if (isInBounds(col, row, GRID_COLS, GRID_ROWS)) {
      for (const ov of mapData.craterOverrides) {
        if (col >= ov.colMin && col <= ov.colMax && row >= ov.rowMin && row <= ov.rowMax) {
          return 'crater';
        }
      }
    }

    // Clamp row to game-grid range so terrain bands extend naturally into the border.
    const effectiveRow = Math.max(0, Math.min(GRID_ROWS - 1, row));
    for (const rule of mapData.terrainRules) {
      if (effectiveRow >= rule.rowMin && effectiveRow <= rule.rowMax) {
        return rule.type as TerrainType;
      }
    }
    return 'flat';
  }

  // ---------------------------------------------------------------------------
  // Slot helpers
  // ---------------------------------------------------------------------------

  private getSlotAt(col: number, row: number): MercurySlot | null {
    return this.slotByPos.get(`${col},${row}`) ?? null;
  }

  private getFootprint(buildingId: string): readonly [number, number][] {
    const building = this.data.getMercuryBuilding(buildingId);
    return (building?.footprint as [number, number][] | undefined) ?? DEFAULT_FOOTPRINT;
  }

  private getFootprintTiles(anchorCol: number, anchorRow: number, buildingId: string): TilePos[] {
    return this.getFootprint(buildingId).map(([dc, dr]) => ({ col: anchorCol + dc, row: anchorRow + dr }));
  }

  // ---------------------------------------------------------------------------
  // Tile drawing
  // ---------------------------------------------------------------------------

  private drawTile(
    col: number,
    row: number,
    terrain: TerrainType,
    building: PlacedBuilding | undefined,
    originX: number,
    timestamp: number,
    reducedMotion: boolean,
  ): void {
    const { x, y } = toScreen(col, row, originX, ORIGIN_Y);
    const colors = TERRAIN_COLORS[terrain];
    drawTileDiamond(this.ctx, x, y, colors.fill, colors.stroke);

    if (this.noBuildTiles.has(`${col},${row}`)) {
      this.ctx.save();
      this.ctx.globalAlpha = 0.24;
      drawTileDiamond(this.ctx, x, y, '#8f2d2d');
      this.ctx.globalAlpha = 0.38;
      this.ctx.strokeStyle = '#c85a5a';
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      this.ctx.moveTo(x - HALF_W + 2, y + 2);
      this.ctx.lineTo(x + HALF_W - 2, y - 2);
      this.ctx.moveTo(x - HALF_W + 6, y + HALF_H - 2);
      this.ctx.lineTo(x + HALF_W - 6, y - HALF_H + 2);
      this.ctx.stroke();
      this.ctx.restore();
    }

    // Draw slot tint overlay for special reserved tiles.
    const slot = this.getSlotAt(col, row);
    if (slot) {
      const tint = SLOT_TINTS[slot.slotType];
      if (tint && !building) {
        this.ctx.save();
        this.ctx.globalAlpha = 0.18;
        drawTileDiamond(this.ctx, x, y, tint);
        this.ctx.restore();
        // Small marker dot at slot centre
        this.ctx.save();
        this.ctx.globalAlpha = 0.55;
        this.ctx.fillStyle = tint;
        this.ctx.beginPath();
        this.ctx.arc(x, y, 4, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.restore();
      }
    }

    if (building) {
      this.drawBuildingSprite(x, y, building);
      if (building.status === 'building') {
        const progress = building.totalBuildYears > 0
          ? building.buildProgressYears / building.totalBuildYears
          : 0;
        this.drawConstructionOverlay(x, y, progress, timestamp, reducedMotion);
      }
    }
  }

  private drawBuildingSprite(cx: number, cy: number, building: PlacedBuilding): void {
    const key = building.buildingId;
    let img = this.imageCache.get(key);

    if (!img) {
      const spritePath = `/assets/svg/buildings/${key.replaceAll('_', '-')}.svg`;
      img = new Image();
      this.imageCache.set(key, img);
      img.src = spritePath;
    }

    if (!img.complete || img.naturalWidth === 0) {
      this.ctx.save();
      this.ctx.fillStyle = '#888888';
      this.ctx.fillRect(cx - 12, cy - 28, 24, 28);
      this.ctx.restore();
      return;
    }

    // Sprite for a 2×2 building: draw centred over the footprint.
    // The visual centre of [[0,0],[1,0],[0,1],[1,1]] in screen space:
    //   avg-x = cx + (HALF_W - HALF_W + 0) / 4 * 4 = cx  (the ±HALF_W terms cancel)
    //   avg-y = cy + HALF_H
    const footprintCx = cx;
    const footprintCy = cy + HALF_H;
    this.ctx.drawImage(img, footprintCx - 32, footprintCy - 64, 64, 64);
  }

  private drawConstructionOverlay(
    cx: number,
    cy: number,
    progress: number,
    timestamp: number,
    reducedMotion: boolean,
  ): void {
    // Centre over the 2×2 footprint (same offset as sprite — see drawBuildingSprite)
    const barCx = cx;
    const barCy = cy + HALF_H + 8;
    const barW = 48;
    const barH = 6;
    const barX = barCx - barW / 2;
    const barY = barCy;

    this.ctx.save();

    if (!reducedMotion) {
      const pulse = Math.sin(timestamp / 400) * 0.12;
      this.ctx.globalAlpha = 0.18 + pulse;
      this.ctx.fillStyle = '#f5a623';
      this.ctx.fillRect(barX - 2, barY - 2, barW + 4, barH + 4);
    }

    this.ctx.globalAlpha = 1;
    this.ctx.fillStyle = 'rgba(0,0,0,0.55)';
    this.ctx.fillRect(barX, barY, barW, barH);

    this.ctx.globalAlpha = 0.9;
    this.ctx.fillStyle = '#c8861e';
    this.ctx.fillRect(barX, barY, barW * progress, barH);

    if (progress > 0 && progress < 1) {
      this.ctx.globalAlpha = 0.8;
      this.ctx.fillStyle = '#e8a030';
      this.ctx.fillRect(barX + barW * progress - 1, barY, 2, barH);
    }

    this.ctx.globalAlpha = 1;
    this.ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    this.ctx.lineWidth = 0.5;
    this.ctx.strokeRect(barX, barY, barW, barH);

    this.ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Hover preview (covers all footprint tiles)
  // ---------------------------------------------------------------------------

  private drawHoverPreview(
    tile: TilePos,
    selectedId: string,
    originX: number,
    timestamp: number,
    reducedMotion: boolean,
  ): void {
    const placement = this._mercuryBuild.validatePlacement(
      selectedId,
      tile.col,
      tile.row,
      this.ignorePlacementCost(),
    );
    const valid = placement.valid;
    const fillColor = valid ? '#44ff88' : '#ff4444';
    const fpTiles = placement.footprintTiles.map(([col, row]) => ({ col, row }));

    this.ctx.save();

    for (const t of fpTiles) {
      if (!isInBounds(t.col, t.row, GRID_COLS, GRID_ROWS)) continue;
      const { x, y } = toScreen(t.col, t.row, originX, ORIGIN_Y);
      this.ctx.globalAlpha = 0.45;
      drawTileDiamond(this.ctx, x, y, fillColor);

      // Outline each footprint tile
      const breathe = reducedMotion ? 0 : Math.sin(timestamp / 450) * 0.12;
      this.ctx.globalAlpha = (valid ? 0.7 : 0.5) + breathe;
      this.ctx.strokeStyle = fillColor;
      this.ctx.lineWidth = valid ? 1.5 : 1;
      this.ctx.beginPath();
      this.ctx.moveTo(x,           y - HALF_H - 2);
      this.ctx.lineTo(x + HALF_W + 2, y);
      this.ctx.lineTo(x,           y + HALF_H + 2);
      this.ctx.lineTo(x - HALF_W - 2, y);
      this.ctx.closePath();
      this.ctx.stroke();
    }

    this.ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Workers stub
  // ---------------------------------------------------------------------------

  private drawBackdrop(originX: number): void {
    const backdrop = this.imageCache.get(BACKDROP_KEY);
    if (!backdrop || !backdrop.complete || backdrop.naturalWidth === 0) {
      return;
    }

    const top = toScreen(0, 0, originX, ORIGIN_Y);
    const right = toScreen(GRID_COLS - 1, 0, originX, ORIGIN_Y);
    const left = toScreen(0, GRID_ROWS - 1, originX, ORIGIN_Y);
    const bottom = toScreen(GRID_COLS - 1, GRID_ROWS - 1, originX, ORIGIN_Y);

    const minX = left.x - HALF_W;
    const maxX = right.x + HALF_W;
    const minY = top.y - HALF_H;
    const maxY = bottom.y + HALF_H;

    this.ctx.save();
    this.ctx.globalAlpha = 0.28;
    this.ctx.drawImage(backdrop, minX, minY, maxX - minX, maxY - minY);
    this.ctx.restore();
  }

  private drawConveyors(timestamp: number, buildings: PlacedBuilding[], originX: number): void {
    const phase = (timestamp / 2000) % 1;

    for (const building of buildings) {
      if (building.status !== 'operational') continue;
      const def = this.data.getMercuryBuilding(building.buildingId);
      if (!def || def.energyDrawGw <= 0) continue;

      const { x, y } = toScreen(building.col, building.row, originX, ORIGIN_Y);
      this.ctx.save();
      this.ctx.globalAlpha = 0.36;
      this.ctx.strokeStyle = '#e8a030';
      this.ctx.lineWidth = 1;

      for (let i = 0; i < 3; i += 1) {
        const offset = ((phase + i * 0.24) % 1) * 22;
        const px = x - 18 + offset;
        const py = y + 10;
        this.ctx.beginPath();
        this.ctx.moveTo(px - 3, py - 3);
        this.ctx.lineTo(px, py);
        this.ctx.lineTo(px - 3, py + 3);
        this.ctx.stroke();
      }

      this.ctx.restore();
    }
  }

  private drawMinerMarkers(originX: number): void {
    const assignments = this.gameState.mercuryMiners().assignments;
    const entries = Object.entries(assignments).filter(([, count]) => count > 0);

    for (const [slotId, count] of entries) {
      const slot = this.data.getMercurySlot(slotId);
      if (!slot) continue;

      const { x, y } = toScreen(slot.col, slot.row, originX, ORIGIN_Y);
      const markerX = x + 14;
      const markerY = y - 10;

      this.ctx.save();
      this.ctx.fillStyle = '#ffcc44';
      this.ctx.beginPath();
      this.ctx.arc(markerX, markerY, 7, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.strokeStyle = '#2f2923';
      this.ctx.lineWidth = 1;
      this.ctx.stroke();

      this.ctx.fillStyle = '#1a1520';
      this.ctx.font = '10px monospace';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(String(count), markerX, markerY + 0.5);
      this.ctx.restore();
    }
  }

  private drawLaunchAnimations(timestamp: number, buildings: PlacedBuilding[], originX: number): void {
    const launchPads = buildings.filter(
      (building) => building.buildingId === 'launch_pad' && building.status === 'operational',
    );

    for (const [index, building] of launchPads.entries()) {
      const phase = ((timestamp / 3000) + index * 0.3) % 1;
      if (phase > 0.15) continue;

      const { x, y } = toScreen(building.col, building.row, originX, ORIGIN_Y);
      const centerY = y + HALF_H - phase * 60;
      const alpha = Math.max(0, 1 - (phase / 0.15));

      this.ctx.save();
      this.ctx.globalAlpha = alpha;
      this.ctx.fillStyle = '#f4d995';
      this.ctx.fillRect(x - 2, centerY - 10, 4, 10);
      this.ctx.fillStyle = '#ff8c4f';
      this.ctx.fillRect(x - 1.5, centerY + 1, 3, 4);
      this.ctx.restore();
    }
  }

  private drawDebugOverlay(originX: number, buildings: PlacedBuilding[]): void {
    const viewport = this._viewportRect();
    const colMin = Math.max(0, viewport.col - 1);
    const rowMin = Math.max(0, viewport.row - 1);
    const colMax = Math.min(GRID_COLS - 1, viewport.col + viewport.cols + 1);
    const rowMax = Math.min(GRID_ROWS - 1, viewport.row + viewport.rows + 1);

    const occupied = new Set<string>();
    for (const building of buildings) {
      const footprint = this.getFootprint(building.buildingId);
      for (const [dc, dr] of footprint) {
        occupied.add(`${building.col + dc},${building.row + dr}`);
      }
    }

    this.ctx.save();
    this.ctx.font = '8px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';

    for (let row = rowMin; row <= rowMax; row += 1) {
      for (let col = colMin; col <= colMax; col += 1) {
        const { x, y } = toScreen(col, row, originX, ORIGIN_Y);
        const key = `${col},${row}`;
        const slot = this.getSlotAt(col, row);
        const isNoBuild = this.noBuildTiles.has(key);
        const isOccupied = occupied.has(key);

        this.ctx.fillStyle = 'rgba(16, 18, 26, 0.75)';
        this.ctx.fillRect(x - 17, y - 7, 34, 14);
        this.ctx.fillStyle = '#d3dae5';
        this.ctx.fillText(`${col},${row}`, x, y);

        const markerY = y + 9;
        this.ctx.fillStyle = slot ? '#7fb0ff' : '#5f6570';
        this.ctx.fillRect(x - 12, markerY, 5, 5);
        this.ctx.fillStyle = isOccupied ? '#f2c56b' : '#59606b';
        this.ctx.fillRect(x - 2, markerY, 5, 5);
        this.ctx.fillStyle = isNoBuild ? '#db6b6b' : '#59606b';
        this.ctx.fillRect(x + 8, markerY, 5, 5);
      }
    }

    this.ctx.restore();
  }

  // NOTE: see TODO.md — worker signal not yet in GameStateService.
  private drawWorkers(): void { /* no-op until Block 9.6 */ }

  // ---------------------------------------------------------------------------
  // Building lookup (footprint-aware)
  // ---------------------------------------------------------------------------

  /**
   * Returns the placed building that occupies (col, row), considering all
   * footprint tiles — not just the anchor.
   */
  private buildingAtTile(col: number, row: number, buildings: PlacedBuilding[]): PlacedBuilding | undefined {
    return buildings.find(b => {
      const fp = this.getFootprint(b.buildingId);
      return fp.some(([dc, dr]) => b.col + dc === col && b.row + dr === row);
    });
  }

  // ---------------------------------------------------------------------------
  // Event handlers
  // ---------------------------------------------------------------------------

  private onMouseMove(e: MouseEvent): void {
    if (this.gameState.interactionLocked()) return;
    // Always track position so edge-scroll knows where the mouse is.
    this.edgeScrollX = e.offsetX;
    this.edgeScrollY = e.offsetY;
    this._mousePosition.set({ x: e.offsetX, y: e.offsetY });
    this.updateHoverFromScreenPos(e.offsetX, e.offsetY);
  }

  /** Recalculate the hovered tile from a viewport pixel position. */
  private updateHoverFromScreenPos(screenX: number, screenY: number): void {
    if (this.gameState.interactionLocked()) return;
    const originX = this.viewW / 2;
    // Un-apply the horizontal scale centred on vw/2 before toGrid.
    const scaleX  = MercuryGridComponent.SCALE_X;
    const drawX   = originX + (screenX - originX) / scaleX;
    const { col, row } = toGrid(drawX - this.panX, screenY - this.panY, originX, ORIGIN_Y);
    if (!isInBounds(col, row, GRID_COLS, GRID_ROWS)) {
      this.hoverTile = null;
      this._hoveredTileInfo.set(null);
      this._hoveredMiningLocation.set(null);
      return;
    }
    this.hoverTile = { col, row };
    const terrain = this.getTerrainAt(col, row);
    const slot = this.getSlotAt(col, row);
    const building = this.buildingAtTile(col, row, this.gameState.mercuryBuildings());
    const buildingName = building
      ? (this.data.getMercuryBuilding(building.buildingId)?.displayName ?? null)
      : null;
    this._hoveredTileInfo.set({ col, row, terrain, buildingName, slotId: slot?.id ?? null });

    // Update mining location tooltip signal.
    const mine = slot?.slotType === 'mining_location'
      ? (this.miningBySlotId.get(slot.id) ?? null)
      : null;
    this._hoveredMiningLocation.set(mine);
  }

  private onMouseLeave(): void {
    this.edgeScrollX = -Infinity;
    this.edgeScrollY = -Infinity;
    this.hoverTile = null;
    this._hoveredTileInfo.set(null);
    this._hoveredMiningLocation.set(null);
    this._mousePosition.set(null);
  }

  private onContextMenu(e: MouseEvent): void {
    e.preventDefault();
    e.stopPropagation();
    this.deselect.emit();
  }

  private onClick(e: MouseEvent): void {
    if (this.gameState.interactionLocked()) return;
    const originX = this.viewW / 2;
    const scaleX  = MercuryGridComponent.SCALE_X;
    const drawX   = originX + (e.offsetX - originX) / scaleX;
    const { col, row } = toGrid(drawX - this.panX, e.offsetY - this.panY, originX, ORIGIN_Y);
    if (!isInBounds(col, row, GRID_COLS, GRID_ROWS)) return;

    const buildings = this.gameState.mercuryBuildings();
    const existing = this.buildingAtTile(col, row, buildings);
    const terrain = this.getTerrainAt(col, row);
    const slot = this.getSlotAt(col, row);

    if (existing) {
      this.tileClicked.emit({ col, row, hasBuilding: true, terrain, slotId: slot?.id ?? null });
      return;
    }

    const selectedId = this.selectedBuildingId();
    if (selectedId !== null) {
      const placement = this._mercuryBuild.validatePlacement(selectedId, col, row, this.ignorePlacementCost());
      if (!placement.valid) {
        if (placement.reason) {
          this._announcementText.set(PLACEMENT_REASON_LABELS[placement.reason]);
        }
        this.tileClicked.emit({ col, row, hasBuilding: false, terrain, slotId: slot?.id ?? null });
        return;
      }

      const buildingData = this.data.getMercuryBuilding(selectedId);
      if (buildingData) {
        this.gameState.placeMercuryBuilding({
          id: crypto.randomUUID(),
          buildingId: selectedId,
          col,
          row,
          status: 'building',
          buildProgressYears: 0,
          totalBuildYears: buildingData.buildTimeYears,
        });
        // Flash all footprint tiles
        const fpTiles = placement.footprintTiles.map(([fpCol, fpRow]) => ({ col: fpCol, row: fpRow }));
        const now = performance.now();
        for (const t of fpTiles) {
          this.freshlyPlaced.set(`${t.col},${t.row}`, now);
        }
        this._announcementText.set(
          `${buildingData.displayName} construction started at column ${col - VIEW_COL_OFFSET + 1}, row ${row - VIEW_ROW_OFFSET + 1}.`,
        );
      }
    }

    this.tileClicked.emit({ col, row, hasBuilding: false, terrain, slotId: slot?.id ?? null });
  }

  private onKeyDown(e: KeyboardEvent): void {
    if (this.gameState.interactionLocked()) return;
    const moves: Record<string, { dc: number; dr: number }> = {
      ArrowLeft:  { dc: -1, dr:  0 },
      ArrowRight: { dc:  1, dr:  0 },
      ArrowUp:    { dc:  0, dr: -1 },
      ArrowDown:  { dc:  0, dr:  1 },
    };
    const move = moves[e.key];
    if (move) {
      e.preventDefault();
      const current = this.hoverTile ?? { col: Math.floor((VIEW_COL_OFFSET + VIEW_COL_LAST) / 2), row: Math.floor((VIEW_ROW_OFFSET + VIEW_ROW_LAST) / 2) };
      const next = {
        col: Math.max(VIEW_COL_OFFSET, Math.min(VIEW_COL_LAST, current.col + move.dc)),
        row: Math.max(VIEW_ROW_OFFSET, Math.min(VIEW_ROW_LAST, current.row + move.dr)),
      };
      this.hoverTile = next;
      const terrain = this.getTerrainAt(next.col, next.row);
      const slot = this.getSlotAt(next.col, next.row);
      const building = this.buildingAtTile(next.col, next.row, this.gameState.mercuryBuildings());
      const buildingName = building
        ? (this.data.getMercuryBuilding(building.buildingId)?.displayName ?? null)
        : null;
      this._hoveredTileInfo.set({ col: next.col, row: next.row, terrain, buildingName, slotId: slot?.id ?? null });
      const mine = slot?.slotType === 'mining_location'
        ? (this.miningBySlotId.get(slot.id) ?? null)
        : null;
      this._hoveredMiningLocation.set(mine);
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      this.deselect.emit();
      return;
    }

    if ((e.key === 'd' || e.key === 'D') && e.shiftKey) {
      e.preventDefault();
      this.debug.toggleDebugEnabled();
      this._announcementText.set(
        this.debug.debugEnabled() ? 'Debug overlay enabled.' : 'Debug overlay disabled.',
      );
      return;
    }

    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (this.hoverTile) {
        // Synthesise a click at keyboard cursor position.
        const { col, row } = this.hoverTile;
        const buildings = this.gameState.mercuryBuildings();
        const existing = this.buildingAtTile(col, row, buildings);
        const terrain = this.getTerrainAt(col, row);
        const slot = this.getSlotAt(col, row);
        if (existing) {
          this.tileClicked.emit({ col, row, hasBuilding: true, terrain, slotId: slot?.id ?? null });
          return;
        }
        const selectedId = this.selectedBuildingId();
        if (selectedId !== null) {
          const placement = this._mercuryBuild.validatePlacement(selectedId, col, row, this.ignorePlacementCost());
          if (!placement.valid) {
            if (placement.reason) {
              this._announcementText.set(PLACEMENT_REASON_LABELS[placement.reason]);
            }
            this.tileClicked.emit({ col, row, hasBuilding: false, terrain, slotId: slot?.id ?? null });
            return;
          }

          const buildingData = this.data.getMercuryBuilding(selectedId);
          if (buildingData) {
            this.gameState.placeMercuryBuilding({
              id: crypto.randomUUID(),
              buildingId: selectedId,
              col,
              row,
              status: 'building',
              buildProgressYears: 0,
              totalBuildYears: buildingData.buildTimeYears,
            });
            const fpTiles = placement.footprintTiles.map(([fpCol, fpRow]) => ({ col: fpCol, row: fpRow }));
            const now = performance.now();
            for (const t of fpTiles) {
              this.freshlyPlaced.set(`${t.col},${t.row}`, now);
            }
            this._announcementText.set(
              `${buildingData.displayName} construction started at column ${col - VIEW_COL_OFFSET + 1}, row ${row - VIEW_ROW_OFFSET + 1}.`,
            );
          }
        }
        this.tileClicked.emit({ col, row, hasBuilding: false, terrain, slotId: slot?.id ?? null });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Template helpers
  // ---------------------------------------------------------------------------

  /** Convert an internal col coordinate to the 1-based user-facing display col. */
  displayCol(col: number): number { return col - VIEW_COL_OFFSET + 1; }
  /** Convert an internal row coordinate to the 1-based user-facing display row. */
  displayRow(row: number): number { return row - VIEW_ROW_OFFSET + 1; }

  terrainLabel(terrain: string): string {
    const labels: Record<string, string> = {
      polar:      'Polar Ice',
      flat:       'Sunlit Plains',
      crater_rim: 'Crater Rim',
      crater:     'Deep Crater',
    };
    return labels[terrain] ?? terrain;
  }

  slotLabel(slotType: string): string {
    const labels: Record<string, string> = {
      mining_location: 'Mining Location',
      refinery:        'Refinery Slot',
      mass_driver:     'Mass Driver Site',
      fusion_reactor:  'Fusion Reactor Site',
    };
    return labels[slotType] ?? slotType;
  }

  /** Returns the slotType for a slot id — called from the template. */
  getSlotType(slotId: string): string {
    const slot = this.data.getMercurySlot(slotId);
    return slot?.slotType ?? '';
  }
}

// Re-export constants for use in parent components.
export { GRID_COLS, GRID_ROWS, HALF_H, HALF_W, TILE_H, TILE_W };

