import type { DataService } from '@app/core/services/data.service';
import type { DebugService } from '@app/core/services/debug.service';
import type { GameStateService } from '@app/core/services/game-state.service';
import type { SettingsService } from '@app/core/services/settings.service';
import type { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import type { MercuryCanvasPalette } from '../mercury-canvas-style-config';
import type { GridViewportRect, TilePos } from './mercury-grid.config';
import type { MercuryGridDataService } from './mercury-grid-data.service';
import { drawMercuryGridFrame } from './mercury-grid-render';
import type { MercuryGridViewport } from './mercury-grid-viewport';

export interface MercuryGridFrameAdapterParams {
  readonly ctx: CanvasRenderingContext2D;
  readonly palette: MercuryCanvasPalette;
  readonly data: DataService;
  readonly debug: DebugService;
  readonly gameState: GameStateService;
  readonly gridData: MercuryGridDataService;
  readonly mercuryBuild: MercuryBuildService;
  readonly settings: SettingsService;
  readonly viewport: MercuryGridViewport;
  readonly viewportRect: GridViewportRect;
  readonly freshlyPlaced: Map<string, number>;
  readonly hoverTile: TilePos | null;
  readonly ignorePlacementCost: boolean;
  readonly imageCache: Map<string, HTMLImageElement>;
  readonly selectedBuildingId: string | null;
  readonly timestamp: number;
}

export interface MercuryGridFrameState {
  readonly paused: boolean;
}

export function drawMercuryGridComponentFrame(
  params: MercuryGridFrameAdapterParams
): MercuryGridFrameState {
  const buildings = params.gameState.mercuryBuildings();
  const paused = params.gameState.isPaused();

  drawMercuryGridFrame({
    ctx: params.ctx,
    palette: params.palette,
    gridData: params.gridData,
    imageCache: params.imageCache,
    buildings,
    data: params.data,
    gameState: params.gameState,
    mercuryBuild: params.mercuryBuild,
    viewportRect: params.viewportRect,
    viewW: params.viewport.viewW,
    panX: params.viewport.panX,
    panY: params.viewport.panY,
    timestamp: params.timestamp,
    originX: params.viewport.viewW / 2,
    reducedMotion: params.settings.reducedMotion(),
    paused,
    selectedId: params.selectedBuildingId,
    hoverTile: params.hoverTile,
    ignorePlacementCost: params.ignorePlacementCost,
    debugEnabled: params.debug.debugEnabled(),
    mercuryShowGrid: params.debug.mercuryShowGrid(),
    freshlyPlaced: params.freshlyPlaced,
  });

  return { paused };
}
