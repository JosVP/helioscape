import { Injectable, inject } from '@angular/core';
import type { MercurySlot, PlacementResult } from '@app/core/models';
import type { MercuryBuilding } from '@app/core/services/data.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { isInBounds } from '@app/shared/utils/mercury-isometric.utils';
import { getMercuryTerrainAt } from '@app/shared/utils/mercury-terrain.utils';
import {
  getMercuryBuildingSlot, isMercuryBuildingAtLimit,
} from '@app/shared/utils/mercury-building-slot.utils';

const GRID_COLS = 128;
const GRID_ROWS = 128;
const DEFAULT_FOOTPRINT: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
];
const TERRAIN_RESTRICTED = ['flat', 'polar', 'crater', 'crater_rim'] as const;

@Injectable({ providedIn: 'root' })
export class MercuryPlacementService {
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);
  private readonly slotByPosition = new Map<string, MercurySlot>();
  private readonly noBuildTiles = new Set<string>();

  constructor() {
    for (const slot of this.data.getMercuryMapData()?.slots ?? []) {
      this.slotByPosition.set(this.key(slot.col, slot.row), slot);
    }
    for (const zone of this.data.getMercuryNoBuildZones()) {
      for (let row = zone.rowMin; row <= zone.rowMax; row += 1) {
        for (let col = zone.colMin; col <= zone.colMax; col += 1) {
          this.noBuildTiles.add(this.key(col, row));
        }
      }
    }
  }

  validate(buildingId: string, col: number, row: number, ignoreCost = false): PlacementResult {
    const definition = this.data.getMercuryBuilding(buildingId);
    if (!definition) return this.result('wrong_slot_type', []);
    const tiles = this.footprintAt(definition, col, row);
    if (definition.unlockCondition && !this.gameState.completedTechs().includes(definition.unlockCondition)) {
      return this.result('research_required', tiles);
    }
    if (isMercuryBuildingAtLimit(definition, this.gameState.mercuryBuildings())) {
      return this.result('instance_limit', tiles);
    }
    const terrainFailure = this.validateTerrain(definition, col, row, tiles);
    if (terrainFailure) return terrainFailure;
    const occupiedTiles = this.occupiedTiles(tiles);
    if (occupiedTiles.length > 0) return this.result('occupied', tiles, occupiedTiles);
    if (!ignoreCost && !this.canAfford(definition)) {
      return this.result('insufficient_materials', tiles);
    }
    return this.result(null, tiles, []);
  }

  private validateTerrain(
    definition: MercuryBuilding,
    anchorCol: number,
    anchorRow: number,
    tiles: [number, number][]
  ): PlacementResult | null {
    const anchorSlot = getMercuryBuildingSlot(
      { col: anchorCol, row: anchorRow }, definition, [...this.slotByPosition.values()],
    );
    const slotType = definition.allowedSlotType ?? null;
    const matchesDedicatedSlot = anchorSlot?.reserved === true && slotType === anchorSlot.slotType;
    const reservedConflicts = tiles.filter(([col, row]) => {
      const slot = this.slotByPosition.get(this.key(col, row));
      return slot?.reserved === true && slot.slotType !== slotType;
    });
    if (reservedConflicts.length > 0) return this.result('reserved_slot', tiles, reservedConflicts);
    const outOfBounds = tiles.filter(([col, row]) => !isInBounds(col, row, GRID_COLS, GRID_ROWS));
    if (outOfBounds.length > 0) return this.result('out_of_bounds', tiles, outOfBounds);
    const noBuild = matchesDedicatedSlot
      ? []
      : tiles.filter(([col, row]) => this.noBuildTiles.has(this.key(col, row)));
    if (noBuild.length > 0) return this.result('no_build', tiles, noBuild);
    const namedSlot = slotType !== null && slotType !== 'any' && slotType !== 'buildable';
    if (!namedSlot && this.isTerrainRestricted(definition.placementRule)) {
      const wrongTerrain = tiles.filter(
        ([col, row]) => this.terrainAt(col, row) !== definition.placementRule
      );
      if (wrongTerrain.length > 0) return this.result('wrong_slot_type', tiles, wrongTerrain);
    }
    if (slotType === 'buildable') {
      const reserved = tiles.filter(([col, row]) => {
        const slot = this.slotByPosition.get(this.key(col, row));
        return slot !== undefined && slot.slotType !== 'buildable';
      });
      if (reserved.length > 0) return this.result('wrong_slot_type', tiles, reserved);
    } else if (slotType && slotType !== 'any' && anchorSlot?.slotType !== slotType) {
      return this.result('wrong_slot_type', tiles);
    }
    if (slotType === 'resource_field' && !this.isCompatibleResourceField(definition, anchorSlot)) {
      return this.result('wrong_slot_type', tiles);
    }
    if (slotType === 'resource_field' && tiles.some(([col, row]) => {
      const slot = this.slotByPosition.get(this.key(col, row));
      return slot?.slotType === 'resource_field' && !this.isCompatibleResourceField(definition, slot);
    })) return this.result('wrong_slot_type', tiles);
    return null;
  }

  private occupiedTiles(tiles: [number, number][]): [number, number][] {
    const occupied = new Set<string>();
    for (const placed of this.gameState.mercuryBuildings()) {
      const footprint =
        this.data.getMercuryBuilding(placed.buildingId)?.footprint ?? DEFAULT_FOOTPRINT;
      for (const [dc, dr] of footprint) occupied.add(this.key(placed.col + dc, placed.row + dr));
    }
    return tiles.filter(([col, row]) => occupied.has(this.key(col, row)));
  }

  private canAfford(definition: MercuryBuilding): boolean {
    const resources = this.gameState.mercuryAvailableResources();
    const cost = this.gameState.quoteMercuryPayment(definition.cost);
    return (
      resources.commonOre >= cost.commonOre &&
      resources.rareMetals >= cost.rareMetals &&
      resources.polarVolatiles >= cost.polarVolatiles
    );
  }

  private terrainAt(col: number, row: number): string {
    const map = this.data.getMercuryMapData();
    if (!map) return 'flat';
    return getMercuryTerrainAt(map, col, row);
  }

  private footprintAt(definition: MercuryBuilding, col: number, row: number): [number, number][] {
    return (definition.footprint ?? DEFAULT_FOOTPRINT).map(([dc, dr]) => [col + dc, row + dr]);
  }

  private isTerrainRestricted(rule: string | undefined): boolean {
    return rule !== undefined && (TERRAIN_RESTRICTED as readonly string[]).includes(rule);
  }

  private isCompatibleResourceField(
    definition: MercuryBuilding,
    anchorSlot: MercurySlot | undefined
  ): boolean {
    if (!anchorSlot || !definition.resourceFieldType) return false;
    const field = this.data.getMercuryMiningLocation(anchorSlot.id);
    return field?.resourceType === definition.resourceFieldType;
  }

  private result(
    reason: PlacementResult['reason'],
    footprintTiles: [number, number][],
    blockedTiles: [number, number][] = footprintTiles
  ): PlacementResult {
    return { valid: reason === null, reason, footprintTiles, blockedTiles };
  }

  private key(col: number, row: number): string {
    return `${col},${row}`;
  }
}
