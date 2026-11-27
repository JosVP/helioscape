import { Injectable, inject } from '@angular/core';
import type { MercuryComponentDelivery, MercuryQueueEntry } from '@app/core/models';
import { AudioService } from '@app/core/services/audio.service';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryRefineryService } from './mercury-refinery.service';
import { completedInfrastructureFlag } from './terraforming/terraforming-infrastructure';

/** Explicit-year work only; the build owner supplies chronology. */
@Injectable({ providedIn: 'root' })
export class MercuryBuildYearProcessorService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly refinery = inject(MercuryRefineryService);
  private readonly eventBus = inject(EventBusService);
  private readonly audio = inject(AudioService);
  private executing = false;

  processYear(year: number): void {
    if (this.executing) return;
    this.executing = true;
    try {
      this.runYear(year, this.gameState.timelineRevision());
    } finally {
      this.executing = false;
    }
  }

  private runYear(year: number, revision: number): void {
    if (!this.reconcileYearArrivals(year, revision)) return;
    for (const building of this.gameState.mercuryBuildings()) {
      if (building.status !== 'building') continue;
      const progress = building.buildProgressYears + 1;
      if (progress >= building.totalBuildYears) {
        this.gameState.updateBuildingStatus(building.id, 'operational', year);
        this.refinery.commissionIncludedMiners(building);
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
      const notify = this.completeBuild(head, year);
      this.gameState.shiftMercuryBuildQueue();
      if (notify) this.notifyCompletion(head.componentId, revision);
    }
  }

  reconcileArrivals(year: number): void {
    if (this.executing) return;
    this.executing = true;
    try {
      this.reconcileYearArrivals(year, this.gameState.timelineRevision());
    } finally {
      this.executing = false;
    }
  }

  private reconcileYearArrivals(year: number, revision: number): boolean {
    for (const delivery of this.gameState.mercuryComponentDeliveries?.() ?? []) {
      if (delivery.arrivalYear > year) continue;
      this.completeDelivery(delivery, year);
      this.gameState.removeMercuryComponentDelivery(delivery.id);
      this.notifyCompletion(delivery.componentId, revision);
      if (this.gameState.timelineRevision() !== revision) return false;
    }
    return this.gameState.timelineRevision() === revision;
  }

  private completeBuild(entry: MercuryQueueEntry, year: number): boolean {
    if (entry.componentId === 'miner') {
      this.gameState.addMinerToPool(1);
      return true;
    }
    if (entry.targetPlanet === 'mercury') return false;
    const destination = this.data.getMercuryDestination(entry.targetPlanet);
    if (!destination) return false;
    this.gameState.addMercuryComponentDelivery({
      id: `${entry.componentId}:${entry.targetPlanet}:${year}:${entry.progressYears}`,
      componentId: entry.componentId,
      targetPlanet: entry.targetPlanet,
      launchedYear: year,
      arrivalYear: year + destination.transitYears,
      projectId: entry.projectId,
    });
    return false;
  }

  private completeDelivery(entry: MercuryComponentDelivery, year: number): void {
    if (entry.projectId && entry.targetPlanet === 'venus') {
      const created = this.gameState.completeVenusCloudSettlementComponent(
        entry.projectId, entry.componentId, year);
      if (created) this.gameState.setCrossPlanetFlag('venus', 'venus_first_cloud_settlement');
      return;
    }
    this.gameState.applyComponentArrival(entry.targetPlanet, entry.componentId);
    this.gameState.setEarthFlag(completedInfrastructureFlag(entry.targetPlanet, entry.componentId), true);
  }

  private notifyCompletion(componentId: string, revision: number): void {
    this.eventBus.mercuryBuildCompleted$.next(componentId);
    if (this.gameState.timelineRevision() !== revision) return;
    if (this.audio.isInitialised()) this.audio.playSfx('mercury_build_complete');
  }
}