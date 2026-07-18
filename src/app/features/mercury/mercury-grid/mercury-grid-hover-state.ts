import { signal } from '@angular/core';
import type { MercuryMiningLocation } from '@app/core/services/data.service';
import type { TerrainType, TilePos } from './mercury-grid.config';
import { tileFromScreenPoint } from './mercury-grid-input';
import type { MercuryGridInteractionService } from './mercury-grid-interaction.service';
import type { MercuryGridViewport } from './mercury-grid-viewport';

export interface MercuryHoveredTileInfo {
  readonly col: number;
  readonly row: number;
  readonly terrain: TerrainType;
  readonly buildingName: string | null;
  readonly slotId: string | null;
}

export class MercuryGridHoverState {
  tile: TilePos | null = null;

  private readonly _tileInfo = signal<MercuryHoveredTileInfo | null>(null);
  readonly tileInfo = this._tileInfo.asReadonly();
  private readonly _miningLocation = signal<MercuryMiningLocation | null>(null);
  readonly miningLocation = this._miningLocation.asReadonly();
  private readonly _mousePosition = signal<{ x: number; y: number } | null>(null);
  readonly mousePosition = this._mousePosition.asReadonly();

  constructor(
    private readonly viewport: MercuryGridViewport,
    private readonly interaction: MercuryGridInteractionService,
  ) {}

  setMousePosition(x: number, y: number): void {
    this._mousePosition.set({ x, y });
  }

  updateFromScreenPoint(screenX: number, screenY: number): void {
    const tile = tileFromScreenPoint(screenX, screenY, this.viewport.screenState());
    if (!tile) {
      this.clearTile();
      return;
    }
    this.updateFromTile(tile);
  }

  updateFromTile(tile: TilePos): void {
    this.tile = tile;
    const hoverInfo = this.interaction.buildHoverInfo(tile);
    this._tileInfo.set(hoverInfo);
    this._miningLocation.set(hoverInfo.miningLocation);
  }

  clearAll(): void {
    this.clearTile();
    this._mousePosition.set(null);
  }

  clearTile(): void {
    this.tile = null;
    this._tileInfo.set(null);
    this._miningLocation.set(null);
  }
}
