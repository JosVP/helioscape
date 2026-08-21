import { Injectable, effect, inject, untracked } from '@angular/core';
import type {
  MercuryDestinationId, MercuryQueueEntry, PlacementResult, PlacedBuilding, ResourceStore,
} from '@app/core/models';
import type { MercuryComponent } from '@app/core/services/data.service';
import { DataService } from '@app/core/services/data.service';
import { AudioService } from '@app/core/services/audio.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryPlacementService } from './mercury-placement.service';
import { completedInfrastructureFlag } from './terraforming/terraforming-infrastructure';
@Injectable({ providedIn: 'root' })
export class MercuryBuildService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);
  private readonly placement = inject(MercuryPlacementService);
  private readonly audio = inject(AudioService);
  private readonly debug = inject(DebugService);
  constructor() {
    effect(() => {
      const year = this.gameState.gameYear();
      untracked(() => this.processYear(year));
    });
  }
  queueComponent(componentId: string, targetPlanet: MercuryDestinationId): boolean {
    const component = this.data.getMercuryComponent(componentId);
    const destination = this.data.getMercuryDestination(targetPlanet);
    if (!component || !destination || !this.hasOperationalMassDriver() || !this.isUnlocked(component) ||
        !this.isBelowInstanceLimit(component, targetPlanet)) {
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
  canBuildComponent(componentId: string, destinationPlanetId: MercuryDestinationId): boolean {
    const component = this.data.getMercuryComponent(componentId);
    return component !== undefined && this.isBelowInstanceLimit(component, destinationPlanetId);
  }

  countQueuedAndBuilt(componentId: string, targetPlanet: MercuryDestinationId): number {
    const queued = this.gameState.mercuryBuildQueue()
      .filter((entry) => entry.componentId === componentId && entry.targetPlanet === targetPlanet).length;
    const inTransit = (this.gameState.mercuryComponentDeliveries?.() ?? [])
      .filter((entry) => entry.componentId === componentId && entry.targetPlanet === targetPlanet).length;
    const bio = this.gameState.bioPhases()[targetPlanet];
    const genericBuilt = this.gameState.earthFlags()[
      completedInfrastructureFlag(targetPlanet, componentId)
    ] ? 1 : 0;
    if (!bio) return queued + inTransit + genericBuilt;
    const builtByComponent: Readonly<Record<string, number>> = {
      odn: bio.odnBuilt ? 1 : 0,
      precipitationEngine: bio.precipitationEnginesBuilt,
      atmosphericCatalystShip: bio.atmosphericCatalystShipsBuilt,
      bioreactor: bio.bioreactorBatchesActive,
    };
    return queued + inTransit + Math.max(genericBuilt, builtByComponent[componentId] ?? 0);
  }
  trainMiner(): boolean {
    const definition = this.data.getMercuryBuilding('miner');
    if (!definition || !this.canTrainMiner() || !this.deductCosts(definition.cost)) return false;
    this.gameState.enqueueMercuryComponent({
      componentId: definition.id,
      targetPlanet: 'mercury',
      progressYears: 0,
      totalYears: definition.buildTimeYears,
    });
    return true;
  }
  canTrainMiner(): boolean {
    const definition = this.data.getMercuryBuilding('miner');
    const resources = this.gameState.mercuryAvailableResources();
    return definition !== undefined
      && this.hasOperationalFactory()
      && resources.commonOre >= definition.cost.commonOre
      && resources.rareMetals >= definition.cost.rareMetals
      && resources.polarVolatiles >= definition.cost.polarVolatiles;
  }
  assignMiner(slotId: string): boolean {
    const miners = this.gameState.mercuryMiners();
    const assigned = miners.assignments[slotId] ?? 0;
    const slot = this.data.getMercurySlot(slotId);
    const placed = slot && this.gameState.mercuryBuildings().find(
      (building) => building.col === slot.col && building.row === slot.row
    );
    const capacity = placed
      ? this.data.getMercuryBuilding(placed.buildingId)?.minerCapacity ?? 0
      : 0;
    if (miners.poolCount <= 0 || placed?.status !== 'operational' || assigned >= capacity) return false;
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
  processYear(_year: number): void {
    this.processArrivals();
    for (const building of this.gameState.mercuryBuildings()) {
      if (building.status !== 'building') continue;
      const progress = building.buildProgressYears + 1;
      if (progress >= building.totalBuildYears) {
        this.gameState.updateBuildingStatus(building.id, 'operational');
        this.commissionIncludedMiners(building);
      } else {
        this.gameState.updateBuildingProgress(building.id, progress);
      }
    }

    const rates = this.gameState.mercuryResourceRates();
    if (rates.commonOre !== 0 || rates.rareMetals !== 0 || rates.polarVolatiles !== 0) {
      this.gameState.updateMercuryResources(rates);
    }

    if (this.gameState.mercuryBuildQueue().length === 0) return;
    this.gameState.advanceMercuryBuildProgress();
    const head = this.gameState.mercuryBuildQueue()[0];
    if (head && head.progressYears >= head.totalYears) {
      this.completeBuild(head);
      this.gameState.shiftMercuryBuildQueue();
    }
  }
  _getComponentDef(componentId: string): MercuryComponent | undefined {
    return this.data.getMercuryComponent(componentId);
  }
  private completeBuild(entry: MercuryQueueEntry): void {
    if (entry.componentId === 'miner') {
      this.gameState.addMinerToPool(1);
      this.eventBus.mercuryBuildCompleted$.next(entry.componentId);
      this.playBuildCompleteSound();
      return;
    }
    if (entry.targetPlanet === 'mercury') {
      return;
    }
    const destination = this.data.getMercuryDestination(entry.targetPlanet);
    if (!destination) return;
    this.gameState.addMercuryComponentDelivery({
      id: `${entry.componentId}:${entry.targetPlanet}:${this.gameState.gameYear()}:${entry.progressYears}`,
      componentId: entry.componentId,
      targetPlanet: entry.targetPlanet,
      launchedYear: this.gameState.gameYear(),
      arrivalYear: this.gameState.gameYear() + destination.transitYears,
      projectId: entry.projectId,
    });
  }

  private processArrivals(): void {
    const year = this.gameState.gameYear();
    for (const delivery of this.gameState.mercuryComponentDeliveries?.() ?? []) {
      if (delivery.arrivalYear > year) continue;
      this.completeDelivery(delivery);
      this.gameState.removeMercuryComponentDelivery(delivery.id);
    }
  }

  private completeDelivery(entry: import('@app/core/models').MercuryComponentDelivery): void {
    if (entry.projectId && entry.targetPlanet === 'venus') {
      const created = this.gameState.completeVenusCloudCityComponent(
        entry.projectId, entry.componentId, this.gameState.gameYear());
      if (created) this.gameState.setCrossPlanetFlag('venus', 'venus_first_sky_city');
      this.eventBus.mercuryBuildCompleted$.next(entry.componentId);
      this.playBuildCompleteSound();
      return;
    }
    this.gameState.applyComponentArrival(entry.targetPlanet, entry.componentId);
    this.gameState.setEarthFlag(
      completedInfrastructureFlag(entry.targetPlanet, entry.componentId),
      true,
    );
    this.eventBus.mercuryBuildCompleted$.next(entry.componentId);
    this.playBuildCompleteSound();
  }
  private playBuildCompleteSound(): void {
    if (this.audio.isInitialised()) this.audio.playSfx('mercury_build_complete');
  }
  commissionIncludedMiners(building: PlacedBuilding): void {
    const count = this.data.getMercuryBuilding(building.buildingId)?.includedMiners ?? 0;
    if (count <= 0) return;
    const slot = this.data.getMercuryMapData()?.slots.find(
      (candidate) => candidate.col === building.col && candidate.row === building.row
    );
    if (!slot) return;
    const assigned = this.gameState.mercuryMiners().assignments[slot.id] ?? 0;
    const minersToAdd = Math.max(0, count - assigned);
    this.gameState.addMinerToPool(minersToAdd);
    for (let index = 0; index < minersToAdd; index += 1) this.gameState.assignMiner(slot.id);
  }
  private isUnlocked(component: MercuryComponent): boolean {
    const condition = component.unlockCondition;
    return condition === null || this.gameState.completedTechs().includes(condition) ||
      this.gameState.earthFlags()[condition] === true;
  }

  private hasOperationalMassDriver(): boolean {
    return this.debug.mercuryBaseAvailable() || this.gameState.mercuryBuildings().some(
      (building) => building.buildingId === 'mass_driver' && building.status === 'operational',
    );
  }

  private hasOperationalFactory(): boolean {
    return this.debug.mercuryBaseAvailable() || this.gameState.mercuryBuildings().some(
      (building) => building.buildingId === 'factory' && building.status === 'operational',
    );
  }
  private isBelowInstanceLimit(component: MercuryComponent, targetPlanet: MercuryDestinationId): boolean {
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
