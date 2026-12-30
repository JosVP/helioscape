import { Injectable, inject } from '@angular/core';
import type { PlacementReason, PlacedBuilding } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SimulationCommandBoundaryService } from '@app/core/systems/simulation-command-boundary.service';
import { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import { PLACEMENT_REASON_LABELS, type TilePos } from './mercury-grid.config';
import { MercuryGridDataService } from './mercury-grid-data.service';

export interface MercuryGridInteractionResult {
  readonly terrain: string;
  readonly slotId: string | null;
  readonly hasBuilding: boolean;
  readonly announcement: string | null;
  readonly placementReason: PlacementReason | null;
  readonly flashedTiles: TilePos[];
}

@Injectable({ providedIn: 'root' })
export class MercuryGridInteractionService {
  private readonly gameState = inject(GameStateService);
  private readonly commandBoundary = inject(SimulationCommandBoundaryService);
  private readonly data = inject(DataService);
  private readonly mercuryBuild = inject(MercuryBuildService);
  private readonly gridData = inject(MercuryGridDataService);

  buildHoverInfo(tile: TilePos) {
    const slot = this.gridData.getSlotAt(tile.col, tile.row);
    const building = this.gridData.buildingAtTile(
      tile.col,
      tile.row,
      this.gameState.mercuryBuildings()
    );
    return {
      col: tile.col,
      row: tile.row,
      terrain: this.gridData.getTerrainAt(tile.col, tile.row),
      buildingName: building
        ? (this.data.getMercuryBuilding(building.buildingId)?.displayName ?? null)
        : null,
      slotId: slot?.id ?? null,
      miningLocation:
        slot?.slotType === 'mining_location' || slot?.slotType === 'resource_field'
          ? this.gridData.getMiningLocation(slot.id)
          : null,
    };
  }

  handlePlacementOrSelection(
    col: number,
    row: number,
    selectedId: string | null,
    ignorePlacementCost: boolean
  ): MercuryGridInteractionResult {
    const selectedDefinition = selectedId ? this.data.getMercuryBuilding(selectedId) : undefined;
    const expectedCost = selectedDefinition ? this.gameState.quoteMercuryPayment(selectedDefinition.cost) : null;
    const synchronized = this.commandBoundary.synchronize();
    const buildings = this.gameState.mercuryBuildings();
    const existing = this.gridData.buildingAtTile(col, row, buildings);
    const terrain = this.gridData.getTerrainAt(col, row);
    const slot = this.gridData.getSlotAt(col, row);
    if (existing) {
      return {
        terrain,
        slotId: slot?.id ?? null,
        hasBuilding: true,
        announcement: null,
        placementReason: null,
        flashedTiles: [],
      };
    }

    if (selectedId === null) {
      return {
        terrain,
        slotId: slot?.id ?? null,
        hasBuilding: false,
        announcement: null,
        placementReason: null,
        flashedTiles: [],
      };
    }

    if (!synchronized) {
      return {
        terrain,
        slotId: slot?.id ?? null,
        hasBuilding: false,
        announcement: 'Resolve the pending phase choice before placing a building.',
        placementReason: null,
        flashedTiles: [],
      };
    }

    const placement = this.mercuryBuild.validatePlacement(
      selectedId,
      col,
      row,
      ignorePlacementCost
    );
    if (!placement.valid) {
      return {
        terrain,
        slotId: slot?.id ?? null,
        hasBuilding: false,
        announcement: placement.reason ? PLACEMENT_REASON_LABELS[placement.reason] : null,
        placementReason: placement.reason,
        flashedTiles: [],
      };
    }

    const buildingData = this.data.getMercuryBuilding(selectedId);
    if (!buildingData) {
      return {
        terrain,
        slotId: slot?.id ?? null,
        hasBuilding: false,
        announcement: null,
        placementReason: null,
        flashedTiles: [],
      };
    }

    const building: PlacedBuilding = {
      id: crypto.randomUUID(),
      buildingId: selectedId,
      col,
      row,
      paidCost: ignorePlacementCost
        ? { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }
        : expectedCost ?? this.gameState.quoteMercuryPayment(buildingData.cost),
      status: 'building',
      buildProgressYears: 0,
      totalBuildYears: buildingData.buildTimeYears,
    };
    if (!this.gameState.placeMercuryBuilding(building, ignorePlacementCost)) {
      return {
        terrain,
        slotId: slot?.id ?? null,
        hasBuilding: false,
        announcement: PLACEMENT_REASON_LABELS.insufficient_materials,
        placementReason: 'insufficient_materials',
        flashedTiles: [],
      };
    }
    this.mercuryBuild.commissionIncludedMiners(building);

    return {
      terrain,
      slotId: slot?.id ?? null,
      hasBuilding: false,
      announcement: `${buildingData.displayName} construction started.`,
      placementReason: null,
      flashedTiles: placement.footprintTiles.map(([fpCol, fpRow]) => ({ col: fpCol, row: fpRow })),
    };
  }
}
