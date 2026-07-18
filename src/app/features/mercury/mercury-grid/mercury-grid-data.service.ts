import { Injectable, inject } from '@angular/core';
import type { PlacedBuilding } from '@app/core/models';
import type { MercuryMiningLocation, MercurySlot } from '@app/core/services/data.service';
import { DataService } from '@app/core/services/data.service';
import { isInBounds } from '@app/shared/utils/mercury-isometric.utils';
import {
  DEFAULT_FOOTPRINT,
  GRID_COLS,
  GRID_ROWS,
  type TerrainType,
  type TilePos,
} from './mercury-grid.config';

@Injectable({ providedIn: 'root' })
export class MercuryGridDataService {
  private readonly data = inject(DataService);
  private slotByPos = new Map<string, MercurySlot>();
  private miningBySlotId = new Map<string, MercuryMiningLocation>();
  private noBuildTiles = new Set<string>();

  initialiseCaches(): void {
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
  }

  clearCaches(): void {
    this.slotByPos.clear();
    this.miningBySlotId.clear();
    this.noBuildTiles.clear();
  }

  getTerrainAt(col: number, row: number): TerrainType {
    const mapData = this.data.getMercuryMapData();
    if (!mapData) return 'flat';

    if (isInBounds(col, row, GRID_COLS, GRID_ROWS)) {
      for (const override of mapData.craterOverrides) {
        if (col >= override.colMin && col <= override.colMax && row >= override.rowMin && row <= override.rowMax) {
          return 'crater';
        }
      }
    }

    const effectiveRow = Math.max(0, Math.min(GRID_ROWS - 1, row));
    for (const rule of mapData.terrainRules) {
      if (effectiveRow >= rule.rowMin && effectiveRow <= rule.rowMax) {
        return rule.type as TerrainType;
      }
    }
    return 'flat';
  }

  getSlotAt(col: number, row: number): MercurySlot | null {
    return this.slotByPos.get(`${col},${row}`) ?? null;
  }

  getMiningLocation(slotId: string): MercuryMiningLocation | null {
    return this.miningBySlotId.get(slotId) ?? null;
  }

  isNoBuildTile(col: number, row: number): boolean {
    return this.noBuildTiles.has(`${col},${row}`);
  }

  getFootprint(buildingId: string): readonly [number, number][] {
    const building = this.data.getMercuryBuilding(buildingId);
    return (building?.footprint as [number, number][] | undefined) ?? DEFAULT_FOOTPRINT;
  }

  getFootprintTiles(anchorCol: number, anchorRow: number, buildingId: string): TilePos[] {
    return this.getFootprint(buildingId).map(([dc, dr]) => ({ col: anchorCol + dc, row: anchorRow + dr }));
  }

  buildingAtTile(col: number, row: number, buildings: PlacedBuilding[]): PlacedBuilding | undefined {
    return buildings.find((building) =>
      this.getFootprint(building.buildingId).some(([dc, dr]) => building.col + dc === col && building.row + dr === row));
  }
}
