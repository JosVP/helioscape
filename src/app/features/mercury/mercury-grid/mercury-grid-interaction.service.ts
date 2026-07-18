import { Injectable, inject } from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import { PLACEMENT_REASON_LABELS, type TilePos } from './mercury-grid.config';
import { MercuryGridDataService } from './mercury-grid-data.service';

@Injectable({ providedIn: 'root' })
export class MercuryGridInteractionService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly mercuryBuild = inject(MercuryBuildService);
  private readonly gridData = inject(MercuryGridDataService);

  buildHoverInfo(tile: TilePos) {
    const slot = this.gridData.getSlotAt(tile.col, tile.row);
    const building = this.gridData.buildingAtTile(tile.col, tile.row, this.gameState.mercuryBuildings());
    return {
      col: tile.col,
      row: tile.row,
      terrain: this.gridData.getTerrainAt(tile.col, tile.row),
      buildingName: building ? (this.data.getMercuryBuilding(building.buildingId)?.displayName ?? null) : null,
      slotId: slot?.id ?? null,
      miningLocation: slot?.slotType === 'mining_location' ? this.gridData.getMiningLocation(slot.id) : null,
    };
  }

  handlePlacementOrSelection(
    col: number,
    row: number,
    selectedId: string | null,
    ignorePlacementCost: boolean,
  ): {
    terrain: string;
    slotId: string | null;
    hasBuilding: boolean;
    announcement: string | null;
    flashedTiles: TilePos[];
  } {
    const buildings = this.gameState.mercuryBuildings();
    const existing = this.gridData.buildingAtTile(col, row, buildings);
    const terrain = this.gridData.getTerrainAt(col, row);
    const slot = this.gridData.getSlotAt(col, row);
    if (existing) {
      return { terrain, slotId: slot?.id ?? null, hasBuilding: true, announcement: null, flashedTiles: [] };
    }

    if (selectedId === null) {
      return { terrain, slotId: slot?.id ?? null, hasBuilding: false, announcement: null, flashedTiles: [] };
    }

    const placement = this.mercuryBuild.validatePlacement(selectedId, col, row, ignorePlacementCost);
    if (!placement.valid) {
      return {
        terrain,
        slotId: slot?.id ?? null,
        hasBuilding: false,
        announcement: placement.reason ? PLACEMENT_REASON_LABELS[placement.reason] : null,
        flashedTiles: [],
      };
    }

    const buildingData = this.data.getMercuryBuilding(selectedId);
    if (!buildingData) {
      return { terrain, slotId: slot?.id ?? null, hasBuilding: false, announcement: null, flashedTiles: [] };
    }

    this.gameState.placeMercuryBuilding({
      id: crypto.randomUUID(),
      buildingId: selectedId,
      col,
      row,
      status: 'building',
      buildProgressYears: 0,
      totalBuildYears: buildingData.buildTimeYears,
    });

    return {
      terrain,
      slotId: slot?.id ?? null,
      hasBuilding: false,
      announcement: `${buildingData.displayName} construction started.`,
      flashedTiles: placement.footprintTiles.map(([fpCol, fpRow]) => ({ col: fpCol, row: fpRow })),
    };
  }
}
