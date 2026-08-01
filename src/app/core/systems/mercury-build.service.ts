import { Injectable, effect, inject, untracked } from '@angular/core';
import type { MercuryQueueEntry, PlacementResult, ResourceStore } from '@app/core/models';
import type { MercuryBuilding, MercuryComponent } from '@app/core/services/data.service';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryPlacementService } from './mercury-placement.service';
import { completedInfrastructureFlag } from './terraforming/terraforming-infrastructure';

/** Manages Mercury component queues, miner assignment, and build completion. */
@Injectable({ providedIn: 'root' })
export class MercuryBuildService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);
  private readonly placement = inject(MercuryPlacementService);

  constructor() {
    effect(() => {
      const year = this.gameState.gameYear();
      untracked(() => this.processYear(year));
    });
  }

  queueComponent(componentId: string, targetPlanet: string): boolean {
    const component = this.data.getMercuryComponent(componentId);
    if (!component || !this.isUnlocked(component) || !this.isBelowInstanceLimit(component, targetPlanet)) {
      return false;
    }
    if (!this.deductCosts(component.cost)) return false;
    this.gameState.enqueueMercuryComponent({
      componentId,
      targetPlanet,
      progressYears: 0,
      totalYears: component.buildTimeYears,
    });
    return true;
  }

  canBuildComponent(componentId: string, destinationPlanetId: string): boolean {
    const component = this.data.getMercuryComponent(componentId);
    return component !== undefined && this.isBelowInstanceLimit(component, destinationPlanetId);
  }

  /** Returns instances currently queued or already built for a destination. */
  countQueuedAndBuilt(componentId: string, targetPlanet: string): number {
    const queued = this.gameState.mercuryBuildQueue()
      .filter((entry) => entry.componentId === componentId && entry.targetPlanet === targetPlanet).length;
    const bio = this.gameState.bioPhases()[targetPlanet];
    const genericBuilt = this.gameState.earthFlags()[
      completedInfrastructureFlag(targetPlanet, componentId)
    ] ? 1 : 0;
    if (!bio) return queued + genericBuilt;
    const builtByComponent: Readonly<Record<string, number>> = {
      odn: bio.odnBuilt ? 1 : 0,
      precipitationEngine: bio.precipitationEnginesBuilt,
      atmosphericCatalystShip: bio.atmosphericCatalystShipsBuilt,
      bioreactor: bio.bioreactorBatchesActive,
    };
    return queued + Math.max(genericBuilt, builtByComponent[componentId] ?? 0);
  }

  trainMiner(): boolean {
    const definition = this.data.getMercuryBuilding('miner');
    if (!definition || !this.deductCosts(definition.cost)) return false;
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
    const assigned = this.gameState.mercuryMiners().assignments[slotId] ?? 0;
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
    return this.placement.validate(buildingId, anchorCol, anchorRow, ignoreCost);
  }

  hasPowerForBuilding(definition: MercuryBuilding): boolean {
    return this.placement.hasPowerFor(definition);
  }

  processYear(_year: number): void {
    for (const building of this.gameState.mercuryBuildings()) {
      if (building.status !== 'building') continue;
      const progress = building.buildProgressYears + 1;
      if (progress >= building.totalBuildYears) {
        this.gameState.updateBuildingStatus(building.id, 'operational');
      } else {
        this.gameState.updateBuildingProgress(building.id, progress);
      }
    }

    if (this.gameState.mercuryBuildQueue().length === 0) return;
    this.gameState.advanceMercuryBuildProgress();
    const head = this.gameState.mercuryBuildQueue()[0];
    if (head && head.progressYears >= head.totalYears) {
      this.completeBuild(head);
      this.gameState.shiftMercuryBuildQueue();
    }
  }

  /** @internal Exposes component metadata to focused tests. */
  _getComponentDef(componentId: string): MercuryComponent | undefined {
    return this.data.getMercuryComponent(componentId);
  }

  private completeBuild(entry: MercuryQueueEntry): void {
    this.gameState.applyComponentArrival(entry.targetPlanet, entry.componentId);
    this.gameState.setEarthFlag(
      completedInfrastructureFlag(entry.targetPlanet, entry.componentId),
      true,
    );
    this.eventBus.mercuryBuildCompleted$.next(entry.componentId);
  }

  private isUnlocked(component: MercuryComponent): boolean {
    const condition = component.unlockCondition;
    return condition === null || this.gameState.completedTechs().includes(condition) ||
      this.gameState.earthFlags()[condition] === true;
  }

  private isBelowInstanceLimit(component: MercuryComponent, targetPlanet: string): boolean {
    return component.maxInstances === null ||
      this.countQueuedAndBuilt(component.id, targetPlanet) < component.maxInstances;
  }

  private deductCosts(cost: ResourceStore): boolean {
    const current = this.gameState.mercuryAvailableResources();
    if (current.commonOre < cost.commonOre || current.rareMetals < cost.rareMetals ||
        current.polarVolatiles < cost.polarVolatiles) {
      return false;
    }
    this.gameState.updateMercuryResources({
      commonOre: -cost.commonOre,
      rareMetals: -cost.rareMetals,
      polarVolatiles: -cost.polarVolatiles,
    });
    return true;
  }

}
