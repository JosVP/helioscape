import { Injectable, inject } from '@angular/core';
import type { MercurySlot, PlacementResult } from '@app/core/models';
import type { MercuryBuilding } from '@app/core/services/data.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { isInBounds } from '@app/shared/utils/mercury-isometric.utils';
import { getMercuryTerrainAt } from '@app/shared/utils/mercury-terrain.utils';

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
    if (!definition) return { valid: false, reason: 'wrong_slot_type', footprintTiles: [] };
    const tiles = this.footprintAt(definition, col, row);
    const terrainFailure = this.validateTerrain(definition, col, row, tiles);
    if (terrainFailure) return terrainFailure;
    if (this.isOccupied(tiles)) return { valid: false, reason: 'occupied', footprintTiles: tiles };
    if (!this.hasPowerFor(definition)) {
      return { valid: false, reason: 'insufficient_power', footprintTiles: tiles };
    }
    if (!ignoreCost && !this.canAfford(definition)) {
      return { valid: false, reason: 'insufficient_materials', footprintTiles: tiles };
    }
    return { valid: true, reason: null, footprintTiles: tiles };
  }

  hasPowerFor(definition: MercuryBuilding): boolean {
    if (definition.energyDrawGw <= 0) return true;
    let producedGw = 0;
    let consumedGw = 0;
    for (const placed of this.gameState.mercuryBuildings()) {
      const placedDefinition = this.data.getMercuryBuilding(placed.buildingId);
      if (!placedDefinition) continue;
      if (placedDefinition.energyDrawGw < 0) {
        producedGw += Math.abs(placedDefinition.energyDrawGw);
      } else {
        consumedGw += placedDefinition.energyDrawGw;
      }
    }
    return consumedGw + definition.energyDrawGw <= producedGw;
  }

  private validateTerrain(
    definition: MercuryBuilding,
    anchorCol: number,
    anchorRow: number,
    tiles: [number, number][]
  ): PlacementResult | null {
    const anchorSlot = this.slotByPosition.get(this.key(anchorCol, anchorRow));
    const slotType = definition.allowedSlotType ?? null;
    const matchesDedicatedSlot = anchorSlot?.reserved === true && slotType === anchorSlot.slotType;
    const reservedConflict = tiles.some(([col, row]) => {
      const slot = this.slotByPosition.get(this.key(col, row));
      return slot?.reserved === true && slot.slotType !== slotType;
    });
    if (reservedConflict) {
      return { valid: false, reason: 'reserved_slot', footprintTiles: tiles };
    }
    for (const [col, row] of tiles) {
      if (!isInBounds(col, row, GRID_COLS, GRID_ROWS)) {
        return { valid: false, reason: 'out_of_bounds', footprintTiles: tiles };
      }
      if (this.noBuildTiles.has(this.key(col, row)) && !matchesDedicatedSlot) {
        return { valid: false, reason: 'no_build', footprintTiles: tiles };
      }
    }
    const namedSlot = slotType !== null && slotType !== 'any' && slotType !== 'buildable';
    if (
      !namedSlot &&
      this.isTerrainRestricted(definition.placementRule) &&
      tiles.some(([col, row]) => this.terrainAt(col, row) !== definition.placementRule)
    ) {
      return { valid: false, reason: 'wrong_slot_type', footprintTiles: tiles };
    }
    if (slotType === 'buildable') {
      const reserved = tiles.some(([col, row]) => {
        const slot = this.slotByPosition.get(this.key(col, row));
        return slot !== undefined && slot.slotType !== 'buildable';
      });
      if (reserved) return { valid: false, reason: 'wrong_slot_type', footprintTiles: tiles };
    } else if (slotType && slotType !== 'any' && anchorSlot?.slotType !== slotType) {
      return { valid: false, reason: 'wrong_slot_type', footprintTiles: tiles };
    }
    if (slotType === 'resource_field' && !this.isCompatibleResourceField(definition, anchorSlot)) {
      return { valid: false, reason: 'wrong_slot_type', footprintTiles: tiles };
    }
    return null;
  }

  private isOccupied(tiles: [number, number][]): boolean {
    const occupied = new Set<string>();
    for (const placed of this.gameState.mercuryBuildings()) {
      const footprint =
        this.data.getMercuryBuilding(placed.buildingId)?.footprint ?? DEFAULT_FOOTPRINT;
      for (const [dc, dr] of footprint) occupied.add(this.key(placed.col + dc, placed.row + dr));
    }
    return tiles.some(([col, row]) => occupied.has(this.key(col, row)));
  }

  private canAfford(definition: MercuryBuilding): boolean {
    const resources = this.gameState.mercuryAvailableResources();
    return (
      resources.commonOre >= definition.cost.commonOre &&
      resources.rareMetals >= definition.cost.rareMetals &&
      resources.polarVolatiles >= definition.cost.polarVolatiles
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

  private key(col: number, row: number): string {
    return `${col},${row}`;
  }
}
