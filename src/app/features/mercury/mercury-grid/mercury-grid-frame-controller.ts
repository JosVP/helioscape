import type { DataService } from '@app/core/services/data.service';
import type { DebugService } from '@app/core/services/debug.service';
import type { GameStateService } from '@app/core/services/game-state.service';
import type { SettingsService } from '@app/core/services/settings.service';
import type { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import type { MercuryCanvasPalette } from '../mercury-canvas-style-config';
import type { GridViewportRect } from './mercury-grid.config';
import type { MercuryGridDataService } from './mercury-grid-data.service';
import { drawMercuryGridComponentFrame } from './mercury-grid-frame-adapter';
import type { MercuryGridHoverState } from './mercury-grid-hover-state';
import type { MercuryGridViewport } from './mercury-grid-viewport';

export interface MercuryGridFrameControllerParams {
  readonly data: DataService;
  readonly debug: DebugService;
  readonly gameState: GameStateService;
  readonly gridData: MercuryGridDataService;
  readonly mercuryBuild: MercuryBuildService;
  readonly settings: SettingsService;
  readonly viewport: MercuryGridViewport;
  readonly hover: MercuryGridHoverState;
  readonly freshlyPlaced: Map<string, number>;
  readonly imageCache: Map<string, HTMLImageElement>;
  readonly getIgnorePlacementCost: () => boolean;
  readonly getSelectedBuildingId: () => string | null;
  readonly getViewportRect: () => GridViewportRect;
  readonly setViewportRect: (rect: GridViewportRect) => void;
}

export class MercuryGridFrameController {
  constructor(private readonly params: MercuryGridFrameControllerParams) {}

  draw(ctx: CanvasRenderingContext2D, timestamp: number, palette: MercuryCanvasPalette): void {
    this.applyEdgeScroll();
    if (this.params.viewport.viewW === 0 || this.params.viewport.viewH === 0) return;

    this.updateViewportRect();
    const state = drawMercuryGridComponentFrame({
      ctx,
      palette,
      data: this.params.data,
      debug: this.params.debug,
      gameState: this.params.gameState,
      gridData: this.params.gridData,
      mercuryBuild: this.params.mercuryBuild,
      settings: this.params.settings,
      viewport: this.params.viewport,
      viewportRect: this.params.getViewportRect(),
      freshlyPlaced: this.params.freshlyPlaced,
      hoverTile: this.params.hover.tile,
      ignorePlacementCost: this.params.getIgnorePlacementCost(),
      imageCache: this.params.imageCache,
      selectedBuildingId: this.params.getSelectedBuildingId(),
      timestamp,
    });

    if (state.paused) this.params.hover.clearTile();
  }

  private applyEdgeScroll(): void {
    if (this.params.gameState.isPaused()) return;
    if (this.params.viewport.applyEdgeScroll()) {
      this.params.hover.updateFromScreenPoint(this.params.viewport.edgeScrollX, this.params.viewport.edgeScrollY);
    }
  }

  private updateViewportRect(): void {
    const next = this.params.viewport.computeViewportRect();
    if (!next) return;
    const current = this.params.getViewportRect();
    if (
      current.col !== next.col ||
      current.row !== next.row ||
      current.cols !== next.cols ||
      current.rows !== next.rows
    ) {
      this.params.setViewportRect(next);
    }
  }
}
