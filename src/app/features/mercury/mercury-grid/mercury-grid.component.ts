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
} from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import { SettingsService } from '@app/core/services/settings.service';
import { HALF_H, HALF_W, TILE_H, TILE_W } from '@app/shared/utils/mercury-isometric.utils';
import { readMercuryCanvasPalette, type MercuryCanvasPalette } from '../mercury-canvas-style-config';
import {
  GRID_COLS,
  GRID_ROWS,
  VIEW_BOTTOM_Y,
  VIEW_COL_OFFSET,
  VIEW_COLS,
  VIEW_HALF_W,
  VIEW_ROW_OFFSET,
  VIEW_ROWS,
  type GridViewportRect,
} from './mercury-grid.config';
import { MercuryGridDataService } from './mercury-grid-data.service';
import type { MercuryGridCanvasHandlers } from './mercury-grid-canvas';
import { MercuryGridFrameController } from './mercury-grid-frame-controller';
import { MercuryGridBuilderService } from './mercury-grid-builder.service';
import { MercuryGridInteractionService } from './mercury-grid-interaction.service';
import { MercuryGridInputController } from './mercury-grid-input-controller';
import { MercuryGridHoverState } from './mercury-grid-hover-state';
import {
  MercuryGridPlacementController,
  type MercuryGridTileClickEvent,
} from './mercury-grid-placement-controller';
import { MercuryGridRuntime } from './mercury-grid-runtime';
import {
  displayMercuryCol,
  displayMercuryRow,
  formatMercurySlotLabel,
  formatMercuryTerrainLabel,
} from './mercury-grid-presenter';
import { MercuryGridViewport } from './mercury-grid-viewport';

@Component({
  selector: 'app-mercury-grid',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [MercuryGridBuilderService],
  templateUrl: './mercury-grid.component.html',
  styleUrl: './mercury-grid.component.scss',
})
export class MercuryGridComponent implements AfterViewInit, OnDestroy {
  @ViewChild('mercuryCanvas')
  private readonly canvasRef!: ElementRef<HTMLCanvasElement>;
  readonly selectedBuildingId = input<string | null>(null);
  readonly ignorePlacementCost = input(false);
  readonly jumpTo = input<{ col: number; row: number } | null>(null);
  readonly tileClicked = output<MercuryGridTileClickEvent>();
  readonly deselect = output<void>();
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  readonly _mercuryBuild = inject(MercuryBuildService);
  private readonly debug = inject(DebugService);
  private readonly settings = inject(SettingsService);
  private readonly gridData = inject(MercuryGridDataService);
  private readonly interaction = inject(MercuryGridInteractionService);
  readonly builder = inject(MercuryGridBuilderService);
  private readonly imageCache = new Map<string, HTMLImageElement>();
  private palette: MercuryCanvasPalette | null = null;
  private readonly freshlyPlaced = new Map<string, number>();
  private readonly viewport = new MercuryGridViewport();
  private readonly hover = new MercuryGridHoverState(this.viewport, this.interaction);
  private readonly _announcementText = signal('');
  readonly announcementText = this._announcementText.asReadonly();
  private readonly placementController = new MercuryGridPlacementController(
    this.interaction,
    this.freshlyPlaced,
    {
      announce: (message) => this._announcementText.set(message),
      emitTileClick: (event) => this.tileClicked.emit(event),
    }
  );
  private readonly inputController = new MercuryGridInputController(
    this.gameState,
    this.debug,
    this.viewport,
    this.hover,
    {
      activateTile: (tile) => this.handlePlacementOrSelection(tile.col, tile.row),
      canActivateWhilePaused: () => this.builder.enabled(),
      announce: (message) => this._announcementText.set(message),
      deselect: () => this.deselect.emit(),
    }
  );
  private readonly canvasHandlers: MercuryGridCanvasHandlers = {
    mouseMove: (event) => this.inputController.onMouseMove(event),
    click: (event) => this.inputController.onClick(event),
    mouseLeave: () => this.inputController.onMouseLeave(),
    keyDown: (event) => this.inputController.onKeyDown(event),
    contextMenu: (event) => this.inputController.onContextMenu(event),
  };
  readonly hoveredTileInfo = this.hover.tileInfo;
  readonly hoveredMiningLocation = this.hover.miningLocation;
  readonly mousePosition = this.hover.mousePosition;
  private readonly _viewportRect = signal<GridViewportRect>({
    col: 0,
    row: 0,
    cols: VIEW_COLS,
    rows: VIEW_ROWS,
  });
  readonly viewportRect = this._viewportRect.asReadonly();
  private readonly frameController = new MercuryGridFrameController({
    data: this.data,
    debug: this.debug,
    gameState: this.gameState,
    gridData: this.gridData,
    mercuryBuild: this._mercuryBuild,
    settings: this.settings,
    viewport: this.viewport,
    hover: this.hover,
    freshlyPlaced: this.freshlyPlaced,
    imageCache: this.imageCache,
    getIgnorePlacementCost: () => this.ignorePlacementCost(),
    getSelectedBuildingId: () => this.selectedBuildingId(),
    getViewportRect: () => this._viewportRect(),
    setViewportRect: (rect) => this._viewportRect.set(rect),
  });
  private readonly runtime = new MercuryGridRuntime({
    gridData: this.gridData,
    handlers: this.canvasHandlers,
    imageCache: this.imageCache,
    viewport: this.viewport,
    renderFrame: (ctx, timestamp) => {
      if (this.palette) this.frameController.draw(ctx, timestamp, this.palette);
    },
  });
  readonly canvasAriaLabel = computed(() =>
    this.builder.enabled()
      ? 'Mercury terrain editor. Select a terrain type, then choose tiles to paint.'
      : this.selectedBuildingId()
        ? 'Mercury surface grid — building placement mode. Use arrow keys to move cursor, Enter to place.'
        : 'Mercury surface grid. Select a building to enter placement mode.'
  );
  constructor() {
    effect(() => {
      const target = this.jumpTo();
      if (target) this.viewport.centerOnTile(target.col, target.row);
    });
  }

  ngAfterViewInit(): void {
    this.palette = readMercuryCanvasPalette(getComputedStyle(document.documentElement));
    this.runtime.init(this.canvasRef.nativeElement);
  }

  ngOnDestroy(): void {
    this.builder.reset();
    this.freshlyPlaced.clear();
    this.runtime.destroy(this.canvasRef?.nativeElement);
  }

  private handlePlacementOrSelection(col: number, row: number): void {
    if (this.builder.enabled()) {
      this.builder.paintTile(col, row);
      return;
    }
    this.placementController.handleTile(
      col,
      row,
      this.selectedBuildingId(),
      this.ignorePlacementCost()
    );
  }

  displayCol(col: number): number {
    return displayMercuryCol(col);
  }

  displayRow(row: number): number {
    return displayMercuryRow(row);
  }

  terrainLabel(terrain: string): string {
    return formatMercuryTerrainLabel(terrain);
  }

  slotLabel(slotType: string): string {
    return formatMercurySlotLabel(slotType);
  }

  getSlotType(slotId: string): string {
    return this.data.getMercurySlot(slotId)?.slotType ?? '';
  }
}

export { GRID_COLS, GRID_ROWS, HALF_H, HALF_W, TILE_H, TILE_W };
