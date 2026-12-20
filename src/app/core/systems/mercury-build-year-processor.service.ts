import { Injectable, inject } from '@angular/core';
import { advanceMercuryWorkMonth, isMercuryWorkComplete } from '@app/core/models/mercury-work-progress';
import type { MercuryComponentDelivery, MercuryQueueEntry } from '@app/core/models';
import { AudioService } from '@app/core/services/audio.service';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryRefineryService } from './mercury-refinery.service';
import { addSimulationMonths, completedSimulationMonthDate, isSimulationDateDue } from './simulation-month-date';
import { completedInfrastructureFlag } from './terraforming/terraforming-infrastructure';
import { settleMercuryMiningProduction } from '../services/game-state/mercury-annual-resource-ledger.reducer';

const zeroResourceStore = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };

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
      this.gameState.beginAnnualMercuryAccounting(year);
      this.creditAnnualProduction(year);
    } finally {
      this.executing = false;
    }
  }

  processMonth(year: number, month: number): void {
    if (this.executing) return;
    this.executing = true;
    try {
      this.runMonth(year, month, this.gameState.timelineRevision());
    } finally {
      this.executing = false;
    }
  }

  private creditAnnualProduction(year: number): void {
    const rates = this.gameState.mercuryResourceRates();
    if (rates.commonOre !== 0 || rates.rareMetals !== 0 || rates.polarVolatiles !== 0) {
      const currentRemainder = this.gameState.colonization().annualResourceLedger
        ?.miningProductionRemainder ?? zeroResourceStore;
      const settlement = settleMercuryMiningProduction(rates, currentRemainder);
      const hasWholeProduction = Object.values(settlement.production).some(amount => amount > 0);
      if (hasWholeProduction) this.gameState.updateMercuryResources(settlement.production);
      this.gameState.recordAnnualMercuryMining(year, settlement.production, settlement.remainder);
    }
  }

  private runMonth(year: number, month: number, revision: number): void {
    const boundary = completedSimulationMonthDate(year, month);
    if (!this.reconcileArrivalsAt(boundary, revision)) return;
    for (const building of this.gameState.mercuryBuildings()) {
      if (building.status !== 'building') continue;
      const progress = advanceMercuryWorkMonth(building.buildProgressYears, building.totalBuildYears);
      if (isMercuryWorkComplete(progress, building.totalBuildYears)) {
        this.gameState.updateBuildingStatus(building.id, 'operational', boundary.year);
        this.refinery.commissionIncludedMiners(building);
      } else {
        this.gameState.updateBuildingProgress(building.id, progress);
      }
      if (this.gameState.timelineRevision() !== revision) return;
    }
    if (this.gameState.mercuryBuildQueue().length === 0) return;
    this.gameState.advanceMercuryBuildProgress();
    const head = this.gameState.mercuryBuildQueue()[0];
    if (head && isMercuryWorkComplete(head.progressYears, head.totalYears)) {
      const notify = this.completeBuild(head, boundary);
      this.gameState.shiftMercuryBuildQueue();
      if (notify) this.notifyCompletion(head.componentId, revision);
    }
  }

  reconcileArrivals(year: number, month: number): void {
    if (this.executing) return;
    this.executing = true;
    try {
      this.reconcileArrivalsAt({ year, month }, this.gameState.timelineRevision());
    } finally {
      this.executing = false;
    }
  }

  private reconcileArrivalsAt(date: { readonly year: number; readonly month: number }, revision: number): boolean {
    for (const delivery of this.gameState.mercuryComponentDeliveries?.() ?? []) {
      if (!isSimulationDateDue({ year: delivery.arrivalYear, month: delivery.arrivalMonth }, date)) continue;
      const completion = this.completeDelivery(delivery, date);
      if (!completion.accepted) continue;
      this.gameState.removeMercuryComponentDelivery(delivery.id);
      if (completion.settlementCreated) {
        this.gameState.setCrossPlanetFlag('venus', 'venus_first_cloud_settlement');
      }
      this.notifyCompletion(delivery.componentId, revision);
      if (this.gameState.timelineRevision() !== revision) return false;
    }
    return this.gameState.timelineRevision() === revision;
  }

  private completeBuild(
    entry: MercuryQueueEntry,
    date: { readonly year: number; readonly month: number },
  ): boolean {
    if (entry.componentId === 'miner') {
      this.gameState.addMinerToPool(1);
      return true;
    }
    if (entry.targetPlanet === 'mercury') return false;
    const destination = this.data.getMercuryDestination(entry.targetPlanet);
    if (!destination) return false;
    const arrival = addSimulationMonths(date, Math.max(1, Math.ceil(destination.transitYears * 12)));
    this.gameState.addMercuryComponentDelivery({
      id: `${entry.componentId}:${entry.targetPlanet}:${date.year}:${date.month}:${entry.progressYears}`,
      componentId: entry.componentId,
      targetPlanet: entry.targetPlanet,
      launchedYear: date.year,
      launchedMonth: date.month,
      arrivalYear: arrival.year,
      arrivalMonth: arrival.month,
      projectId: entry.projectId,
      ...(entry.projectKind ? { projectKind: entry.projectKind } : {}),
    });
    if (entry.projectKind === 'terminator_propulsion' && entry.projectId) {
      this.gameState.markVenusTerminatorPropulsionInTransit(entry.projectId);
    }
    return false;
  }

  private completeDelivery(entry: MercuryComponentDelivery,
    date: { readonly year: number; readonly month: number }): { readonly accepted: boolean;
      readonly settlementCreated: boolean } {
    if (entry.projectId && entry.projectKind === 'cloud_settlement' && entry.targetPlanet === 'venus') {
      const result = this.gameState.completeVenusCloudSettlementComponent(entry, date);
      return { accepted: result.accepted, settlementCreated: result.settlementCreated };
    }
    if (entry.projectId && entry.projectKind === 'terminator' && entry.targetPlanet === 'venus') {
      const result = this.gameState.completeVenusTerminatorComponent(entry, date);
      return { accepted: result.accepted, settlementCreated: false };
    }
    if (entry.projectId && entry.projectKind === 'terminator_propulsion' && entry.targetPlanet === 'venus') {
      return {
        accepted: this.gameState.completeVenusTerminatorPropulsionOrder(entry, date.year),
        settlementCreated: false,
      };
    }
    if (entry.projectId && entry.projectKind === 'research_outpost') {
      return {
        accepted: this.gameState.completeResearchOutpostDelivery(entry, date),
        settlementCreated: false,
      };
    }
    if (entry.projectId || entry.projectKind) return { accepted: false, settlementCreated: false };
    this.gameState.applyComponentArrival(entry.targetPlanet, entry.componentId);
    this.gameState.setEarthFlag(completedInfrastructureFlag(entry.targetPlanet, entry.componentId), true);
    return { accepted: true, settlementCreated: false };
  }

  private notifyCompletion(componentId: string, revision: number): void {
    this.eventBus.mercuryBuildCompleted$.next(componentId);
    if (this.gameState.timelineRevision() !== revision) return;
    if (this.audio.isInitialised()) this.audio.playSfx('mercury_build_complete');
  }
}