import { Injectable, inject } from '@angular/core';
import type {
  MercuryDestinationId, PlacementResult, PlacedBuilding, ResourceStore,
} from '@app/core/models';
import type { MercuryComponent } from '@app/core/services/data.service';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { mercuryBuildTimelineEffect } from './mercury-build-timeline';
import { MercuryBuildYearProcessorService } from './mercury-build-year-processor.service';
import { MercuryPlacementService } from './mercury-placement.service';
import { MercuryRefineryService } from './mercury-refinery.service';
import { MoonSystemService } from './moon-system.service';
import { completedInfrastructureFlag } from './terraforming/terraforming-infrastructure';
@Injectable({ providedIn: 'root' })
export class MercuryBuildService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly processor = inject(MercuryBuildYearProcessorService);
  private readonly placement = inject(MercuryPlacementService);
  private readonly refinery = inject(MercuryRefineryService);
  private readonly moons = inject(MoonSystemService);
  private readonly debug = inject(DebugService);
  constructor() {
    mercuryBuildTimelineEffect(this.gameState, year => this.processYear(year),
      year => this.processor.reconcileArrivals(year));
  }
  queueComponent(componentId: string, targetPlanet: MercuryDestinationId): boolean {
    const component = this.data.getMercuryComponent(componentId);
    const destination = this.data.getMercuryDestination(targetPlanet);
    if (!component || !destination || this.moons.isDestroyed(targetPlanet) || !this.hasOperationalMassDriver() ||
      !this.isUnlocked(component) || !this.isBelowInstanceLimit(component, targetPlanet)) {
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
    return component !== undefined && !this.moons.isDestroyed(destinationPlanetId)
      && this.isBelowInstanceLimit(component, destinationPlanetId);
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
    this.gameState.enqueueMercuryComponent({ componentId: definition.id, targetPlanet: 'mercury',
      progressYears: 0, totalYears: definition.buildTimeYears });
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
    return this.refinery.assignMiner(slotId);
  }
  unassignMiner(slotId: string): boolean {
    return this.refinery.unassignMiner(slotId);
  }
  validatePlacement(
    buildingId: string, anchorCol: number, anchorRow: number, ignoreCost = false,
  ): PlacementResult {
    return this.placement.validate(buildingId, anchorCol, anchorRow, ignoreCost);
  }
  processYear(year: number): void {
    this.processor.processYear(year);
  }
  _getComponentDef(componentId: string): MercuryComponent | undefined {
    return this.data.getMercuryComponent(componentId);
  }
  commissionIncludedMiners(building: PlacedBuilding): void { this.refinery.commissionIncludedMiners(building); }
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
