import { Injectable, effect, inject, untracked } from '@angular/core';
import type { MercuryQueueEntry, PlacementResult, ResourceStore } from '@app/core/models';
import type { MercuryComponent, MercurySlot } from '@app/core/services/data.service';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { isInBounds } from '@app/shared/utils/mercury-isometric.utils';

const GRID_COLS = 128;
const GRID_ROWS = 128;
const DEFAULT_FOOTPRINT: ReadonlyArray<readonly [number, number]> = [[0, 0], [1, 0], [0, 1], [1, 1]];

/**
 * MercuryBuildService — manages the Mercury orbital component build queue.
 *
 * Processes one queue entry per game-year tick (the head entry advances by 1 year).
 * When an entry completes, applies its arrival effect to the target planet's PlanetBioState
 * and emits mercuryBuildCompleted$ so downstream systems (future AudioService, HUD) can react.
 *
 * This service is separate from the Mercury grid-building placement system. It handles:
 *   - ODN (Orbital Deployment Network)
 *   - Precipitation Engines
 *   - Atmospheric Catalyst Ships
 *   - Orbital Bioreactors
 *
 * NOTE: This service is providedIn: 'root' but must be injected by something in the
 * application tree for its effect() to run. Wire it up in GameShellComponent once that
 * stub is replaced (see TODO.md: Routes — GameShellComponent stub).
 *
 * Public API consumed by the Mercury HUD (Block 9):
 *   queueComponent(componentId, targetPlanet): boolean
 */
@Injectable({ providedIn: 'root' })
export class MercuryBuildService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);
  private readonly slotByPos = new Map<string, MercurySlot>();
  private readonly noBuildTiles = new Set<string>();

  constructor() {
    const mapData = this.data.getMercuryMapData();
    for (const slot of mapData?.slots ?? []) {
      this.slotByPos.set(`${slot.col},${slot.row}`, slot);
    }
    for (const zone of this.data.getMercuryNoBuildZones()) {
      for (let row = zone.rowMin; row <= zone.rowMax; row += 1) {
        for (let col = zone.colMin; col <= zone.colMax; col += 1) {
          this.noBuildTiles.add(`${col},${row}`);
        }
      }
    }

    effect(() => {
      const year = this.gameState.gameYear();
      untracked(() => this.processYear(year));
    });
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  /**
   * Validates and enqueues an orbital component build for the given target planet.
   *
   * Validation order:
   *   1. Component must exist in DataService.
   *   2. Unlock condition must be met (completedTechs or earthFlags).
   *   3. maxInstances must not be exceeded (counts both in-queue and already-built).
   *   4. Mercury resources must be sufficient.
   *
   * Resources are only deducted after all other checks pass.
   *
   * Returns true on success, false on any validation failure.
   */
  queueComponent(componentId: string, targetPlanet: string): boolean {
    const component = this.data.getMercuryComponent(componentId);
    if (!component) {
      return false;
    }

    if (component.unlockCondition !== null && !this._unlockConditionMet(component.unlockCondition)) {
      return false;
    }

    if (
      component.maxInstances !== null &&
      this._countQueuedAndBuilt(componentId, targetPlanet) >= component.maxInstances
    ) {
      return false;
    }

    if (!this._deductCosts(component.cost)) {
      return false;
    }

    this.gameState.enqueueMercuryComponent({
      componentId,
      targetPlanet,
      progressYears: 0,
      totalYears: component.buildTimeYears,
    });

    return true;
  }

  /**
   * Returns true when the given component can be built for the destination planet:
   * - Component exists
   * - maxInstances is null (unlimited), OR the count of already-built + in-queue
   *   is below the limit.
   *
   * Pure query — no side effects. Used by the sidebar to disable queue buttons.
   */
  canBuildComponent(componentId: string, destinationPlanetId: string): boolean {
    const component = this.data.getMercuryComponent(componentId);
    if (!component) return false;
    if (component.maxInstances === null) return true;
    return this._countQueuedAndBuilt(componentId, destinationPlanetId) < component.maxInstances;
  }

  trainMiner(): boolean {
    const minerDef = this.data.getMercuryBuilding('miner');
    if (!minerDef) return false;
    if (!this._deductCosts(minerDef.cost)) return false;
    this.gameState.addMinerToPool(1);
    return true;
  }

  assignMiner(slotId: string): boolean {
    const miners = this.gameState.mercuryMiners();
    const assigned = miners.assignments[slotId] ?? 0;
    if (miners.poolCount <= 0 || assigned >= 3) return false;
    this.gameState.assignMiner(slotId);
    return true;
  }

  unassignMiner(slotId: string): boolean {
    const miners = this.gameState.mercuryMiners();
    const assigned = miners.assignments[slotId] ?? 0;
    if (assigned <= 0) return false;
    this.gameState.unassignMiner(slotId);
    return true;
  }

  validatePlacement(
    buildingId: string,
    anchorCol: number,
    anchorRow: number,
    ignoreCost = false,
  ): PlacementResult {
    const buildingDef = this.data.getMercuryBuilding(buildingId);
    if (!buildingDef) {
      return { valid: false, reason: 'wrong_slot_type', footprintTiles: [] };
    }

    const footprint = buildingDef.footprint ?? [...DEFAULT_FOOTPRINT];
    const footprintTiles = footprint.map(([dc, dr]) => [anchorCol + dc, anchorRow + dr] as [number, number]);

    for (const [col, row] of footprintTiles) {
      if (!isInBounds(col, row, GRID_COLS, GRID_ROWS)) {
        return { valid: false, reason: 'out_of_bounds', footprintTiles };
      }
      if (this._isNoBuild(col, row)) {
        return { valid: false, reason: 'no_build', footprintTiles };
      }
    }

    // Terrain validation: applies when there is no specific named slot-type restriction.
    // Buildings with placementRule 'flat', 'polar', 'crater', or 'crater_rim' must have
    // ALL footprint tiles on that terrain type.
    const slotType = buildingDef.allowedSlotType ?? null;
    const hasNamedSlotType = slotType !== null && slotType !== 'any' && slotType !== 'buildable';
    const TERRAIN_RESTRICTED = ['flat', 'polar', 'crater', 'crater_rim'] as const;
    if (!hasNamedSlotType &&
        buildingDef.placementRule &&
        (TERRAIN_RESTRICTED as readonly string[]).includes(buildingDef.placementRule)) {
      for (const [col, row] of footprintTiles) {
        if (this._getTerrainAt(col, row) !== buildingDef.placementRule) {
          return { valid: false, reason: 'wrong_slot_type', footprintTiles };
        }
      }
    }

    if (slotType && slotType !== 'any') {
      if (slotType === 'buildable') {
        // 'buildable' means any open ground tile — but not a reserved special slot.
        // Check all footprint tiles so the building can't straddle a reserved slot.
        for (const [col, row] of footprintTiles) {
          const slot = this.slotByPos.get(`${col},${row}`);
          if (slot && slot.slotType !== 'buildable') {
            return { valid: false, reason: 'wrong_slot_type', footprintTiles };
          }
        }
      } else {
        // Named slot types: only the anchor tile must be on the matching slot.
        // The building occupies the slot at its anchor and extends onto adjacent ground.
        const anchorSlot = this.slotByPos.get(`${anchorCol},${anchorRow}`);
        if (!anchorSlot || anchorSlot.slotType !== slotType) {
          return { valid: false, reason: 'wrong_slot_type', footprintTiles };
        }
      }
    }

    const occupied = new Set<string>();
    const placedBuildings = this.gameState.mercuryBuildings();
    for (const placed of placedBuildings) {
      const placedDef = this.data.getMercuryBuilding(placed.buildingId);
      const placedFootprint = placedDef?.footprint ?? [...DEFAULT_FOOTPRINT];
      for (const [dc, dr] of placedFootprint) {
        occupied.add(`${placed.col + dc},${placed.row + dr}`);
      }
    }

    for (const [col, row] of footprintTiles) {
      if (occupied.has(`${col},${row}`)) {
        return { valid: false, reason: 'occupied', footprintTiles };
      }
    }

    if (!ignoreCost) {
      const current = this.gameState.mercuryAvailableResources();
      const cost = buildingDef.cost;
      if (
        current.commonOre < cost.commonOre ||
        current.rareMetals < cost.rareMetals ||
        current.polarVolatiles < cost.polarVolatiles
      ) {
        return { valid: false, reason: 'insufficient_materials', footprintTiles };
      }
    }

    return { valid: true, reason: null, footprintTiles };
  }

  // ---------------------------------------------------------------------------
  // Year processing — called via effect()
  // ---------------------------------------------------------------------------

  processYear(_year: number): void {
    const queue = this.gameState.mercuryBuildQueue();
    if (queue.length === 0) {
      return;
    }

    this.gameState.advanceMercuryBuildProgress();

    // Re-read after the update — the signal is updated synchronously.
    const updatedHead = this.gameState.mercuryBuildQueue()[0];
    if (updatedHead && updatedHead.progressYears >= updatedHead.totalYears) {
      this._completeBuild(updatedHead);
      this.gameState.shiftMercuryBuildQueue();
    }
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  private _completeBuild(entry: MercuryQueueEntry): void {
    // Apply bio-state effects before emitting, so any immediate subscriber sees updated state.
    this.gameState.applyComponentArrival(entry.targetPlanet, entry.componentId);
    this.eventBus.mercuryBuildCompleted$.next(entry.componentId);
    // TODO: Play a build-complete sound via AudioService when it is implemented.
    // See docs/agents/TODO.md: "MercuryBuildService — AudioService on build complete".
  }

  /**
   * Returns true if the given condition string is satisfied.
   * A condition is met if it is either a completed tech id or a truthy earthFlag key.
   */
  private _unlockConditionMet(condition: string): boolean {
    return (
      this.gameState.completedTechs().includes(condition) ||
      this.gameState.earthFlags()[condition] === true
    );
  }

  /**
   * Deducts the given resource costs from the Mercury inventory.
   * Returns false (without deducting anything) if any resource is insufficient.
   * Returns true and applies the deduction on success.
   */
  private _deductCosts(cost: ResourceStore): boolean {
    const current = this.gameState.mercuryAvailableResources();
    if (
      current.commonOre < cost.commonOre ||
      current.rareMetals < cost.rareMetals ||
      current.polarVolatiles < cost.polarVolatiles
    ) {
      return false;
    }

    this.gameState.updateMercuryResources({
      commonOre: -cost.commonOre,
      rareMetals: -cost.rareMetals,
      polarVolatiles: -cost.polarVolatiles,
    });

    return true;
  }

  /**
   * Counts how many instances of a component are currently in-queue or already built
   * for the given target planet. Used to enforce maxInstances.
   */
  private _countQueuedAndBuilt(componentId: string, targetPlanet: string): number {
    const inQueue = this.gameState
      .mercuryBuildQueue()
      .filter((e) => e.componentId === componentId && e.targetPlanet === targetPlanet).length;

    const bio = this.gameState.bioPhases()[targetPlanet];
    let built = 0;
    if (bio) {
      switch (componentId) {
        case 'odn':
          built = bio.odnBuilt ? 1 : 0;
          break;
        case 'precipitationEngine':
          built = bio.precipitationEnginesBuilt;
          break;
        case 'atmosphericCatalystShip':
          built = bio.atmosphericCatalystShipsBuilt;
          break;
        case 'bioreactor':
          built = bio.bioreactorBatchesActive;
          break;
        default:
          built = 0;
      }
    }

    return inQueue + built;
  }

  private _isNoBuild(col: number, row: number): boolean {
    return this.noBuildTiles.has(`${col},${row}`);
  }

  private _getTerrainAt(col: number, row: number): string {
    const mapData = this.data.getMercuryMapData();
    if (!mapData) return 'flat';

    if (isInBounds(col, row, GRID_COLS, GRID_ROWS)) {
      for (const ov of mapData.craterOverrides) {
        if (col >= ov.colMin && col <= ov.colMax && row >= ov.rowMin && row <= ov.rowMax) {
          return 'crater';
        }
      }
    }

    const effectiveRow = Math.max(0, Math.min(GRID_ROWS - 1, row));
    for (const rule of mapData.terrainRules) {
      if (effectiveRow >= rule.rowMin && effectiveRow <= rule.rowMax) {
        return rule.type;
      }
    }
    return 'flat';
  }

  /**
   * Returns the static component definition for a given id.
   * Used in tests to introspect component metadata without reaching into DataService.
   * @internal
   */
  _getComponentDef(componentId: string): MercuryComponent | undefined {
    return this.data.getMercuryComponent(componentId);
  }
}
