import { drawTileDiamond, toScreen } from '@app/shared/utils/mercury-isometric.utils';
import type { PlacedBuilding } from '@app/core/models';
import type { DataService } from '@app/core/services/data.service';
import type { GameStateService } from '@app/core/services/game-state.service';
import type { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import type { MercuryCanvasPalette } from '../mercury-canvas-style-config';
import { BACKDROP_KEY, ORIGIN_Y, type TilePos } from './mercury-grid.config';
import { GRID_SCALE_X } from './mercury-grid-camera';
import type { MercuryGridDataService } from './mercury-grid-data.service';
import { drawGridTile, drawPlacedBuildings } from './mercury-grid-draw-tiles';
import { drawResourceFieldHolograms } from './mercury-grid-draw-holograms';
import {
  drawBackdrop,
  drawConveyors,
  drawDebugOverlay,
  drawLaunchAnimations,
  drawMinerMarkers,
} from './mercury-grid-draw-effects';
import { drawPlacementPreview } from './mercury-grid-draw-placement';
import {
  buildOccupiedMercuryTileIndices,
  forEachVisibleMercuryTile,
  mercuryTileIndex,
} from './mercury-grid-visible-tiles';

export interface MercuryGridFrameParams {
  ctx: CanvasRenderingContext2D;
  palette: MercuryCanvasPalette;
  gridData: MercuryGridDataService;
  imageCache: Map<string, HTMLImageElement>;
  buildings: PlacedBuilding[];
  data: DataService;
  gameState: GameStateService;
  mercuryBuild: MercuryBuildService;
  viewportRect: { col: number; row: number; cols: number; rows: number };
  viewW: number;
  panX: number;
  panY: number;
  timestamp: number;
  originX: number;
  reducedMotion: boolean;
  paused: boolean;
  selectedId: string | null;
  hoverTile: TilePos | null;
  ignorePlacementCost: boolean;
  debugEnabled: boolean;
  mercuryShowGrid: boolean;
  freshlyPlaced: Map<string, number>;
}

export function drawMercuryGridFrame(params: MercuryGridFrameParams): void {
  const {
    ctx,
    palette,
    gridData,
    imageCache,
    buildings,
    data,
    gameState,
    mercuryBuild,
    viewportRect,
    viewW,
    panX,
    panY,
    timestamp,
    originX,
    reducedMotion,
    paused,
    selectedId,
    hoverTile,
    ignorePlacementCost,
    debugEnabled,
    mercuryShowGrid,
    freshlyPlaced,
  } = params;

  ctx.fillStyle = '#1a1520';
  ctx.fillRect(0, 0, viewW, ctx.canvas.height);
  ctx.save();
  ctx.translate(viewW / 2, 0);
  ctx.scale(GRID_SCALE_X, 1);
  ctx.translate(-viewW / 2 + panX, panY);

  drawBackdrop(ctx, imageCache, BACKDROP_KEY, originX);
  if (mercuryShowGrid) {
    const occupiedTileIndices = buildOccupiedMercuryTileIndices(gridData, buildings);
    forEachVisibleMercuryTile(viewportRect, (col, row) => {
      drawGridTile(
        ctx,
        gridData,
        col,
        row,
        gridData.getTerrainAt(col, row),
        occupiedTileIndices.has(mercuryTileIndex(col, row)),
        originX,
        true
      );
    });
  }
  drawPlacedBuildings(ctx, data, imageCache, buildings, originX, timestamp, reducedMotion, palette);

  drawPlacementFlashes(ctx, originX, timestamp, reducedMotion, freshlyPlaced);
  drawResourceFieldHolograms({
    ctx,
    data,
    buildings,
    gridData,
    imageCache,
    selectedBuildingId: selectedId,
    originX,
    timestamp,
    reducedMotion,
  });
  if (!reducedMotion) {
    drawConveyors(ctx, data, timestamp, buildings, originX, palette.accentGlow);
  }
  drawMinerMarkers(ctx, data, gameState, originX);
  if (!reducedMotion) {
    drawLaunchAnimations(ctx, timestamp, buildings, originX);
  }

  if (!paused && selectedId !== null && hoverTile !== null) {
    const placement = mercuryBuild.validatePlacement(
      selectedId,
      hoverTile.col,
      hoverTile.row,
      ignorePlacementCost
    );
    drawPlacementPreview({
      ctx,
      imageCache,
      definition: data.getMercuryBuilding(selectedId),
      placement,
      anchorCol: hoverTile.col,
      anchorRow: hoverTile.row,
      originX,
      timestamp,
      reducedMotion,
    });
  }

  if (debugEnabled) {
    drawDebugOverlay(ctx, gridData, viewportRect, buildings, originX);
  }
  ctx.restore();
}

function drawPlacementFlashes(
  ctx: CanvasRenderingContext2D,
  originX: number,
  timestamp: number,
  reducedMotion: boolean,
  freshlyPlaced: Map<string, number>
): void {
  if (reducedMotion) {
    freshlyPlaced.clear();
    return;
  }

  for (const [key, flashTime] of freshlyPlaced) {
    const elapsed = timestamp - flashTime;
    if (elapsed >= 800) {
      freshlyPlaced.delete(key);
      continue;
    }
    const [col, row] = key.split(',').map(Number);
    const { x, y } = toScreen(col, row, originX, ORIGIN_Y);
    ctx.save();
    ctx.globalAlpha = (1 - elapsed / 800) * 0.55;
    drawTileDiamond(ctx, x, y, '#ffffff');
    ctx.restore();
  }
}
