import { Injectable, inject } from '@angular/core';
import type { AsteroidDelivery, DysonShadeOrder, TerraformingPlanetId } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingCostService } from './terraforming-cost.service';
import { TerraformingLookupService } from './terraforming-lookup.service';
import { TerraformingProgressionService } from './terraforming-progression.service';
import { remainingControlledWater } from '@app/core/services/game-state/controlled-water-state.facade';
import { availableControlledWaterCaps, rollControlledWaterCap } from './terraforming-controlled-water';
import { DataService } from '@app/core/services/data.service';
import { controlledWaterSiteBlocker } from './controlled-water-site-safety';

@Injectable({ providedIn: 'root' })
export class TerraformingTransitService {
  private readonly gameState = inject(GameStateService);
  private readonly lookup = inject(TerraformingLookupService);
  private readonly costs = inject(TerraformingCostService);
  private readonly progression = inject(TerraformingProgressionService);
  private readonly data = inject(DataService);

  processInTransitOrders(planetId: string, year: number): void {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return;

    const arrivedShade = tf.dysonShadeInTransit.filter((order) => order.arrivalYear <= year);
    for (const order of arrivedShade) {
      this.gameState.applyDysonShadeArrival(planetId, order.panelCount);
    }
    if (arrivedShade.length > 0) {
      this.gameState.removeDysonShadeArrivals(planetId, year);
      this.checkDysonShadeCoolingComplete(planetId);
    }

    const arrivedWater = tf.asteroidDeliveries.filter((delivery) => delivery.arrivalYear <= year);
    if (arrivedWater.length && controlledWaterSiteBlocker(this.data, this.gameState.colonization(), planetId)) return;
    for (const delivery of arrivedWater) {
      if (!this.gameState.deliverControlledWater(planetId, delivery.waterVolume)) {
        throw new Error(`Unable to deliver reserved asteroid water to ${planetId}`);
      }
    }
    if (arrivedWater.length > 0) {
      this.gameState.removeAsteroidArrivals(planetId, year);
      this.checkAsteroidWaterComplete(planetId, year);
    }
  }

  orderDysonShadeAllocation(planetId: string, panelCount: number): void {
    const config = this.lookup.getDysonShadeConfig(planetId);
    if (!this.gameState.terraforming()[planetId] || !config) return;

    const cost = config.costPerUnit.dysonPercent * panelCount;
    if (!this.costs.canAffordCost({ dysonPercent: cost })) return;
    this.costs.deductCost({ dysonPercent: cost });

    const year = this.gameState.gameYear();
    const order: DysonShadeOrder = { orderedYear: year, panelCount, arrivalYear: year + config.transitYears };
    this.gameState.queueDysonShadeOrder(order);
  }

  orderAsteroidWater(planetId: string, units: number): void {
    const tf = this.gameState.terraforming()[planetId];
    const config = this.lookup.getAsteroidWaterConfig(planetId);
    if (!tf || !config || !Number.isSafeInteger(units) || units <= 0
      || planetId === 'venus' && tf.venusOpeningDecision === 'europa_impact'
      || controlledWaterSiteBlocker(this.data, this.gameState.colonization(), planetId)) return;

    const remaining = this.asteroidWaterRemainingCapacity(planetId);
    if (remaining <= 0) return;

    const effectiveUnits = Math.min(units, remaining);
    const mineralCost = this.gameState.quoteMercuryPayment({
      rareMetals: config.mineralCostPerUnit * effectiveUnits,
    }).rareMetals;
    const coverage = this.gameState.planets()[planetId]?.waterCoveragePercent;
    if (!tf.controlledWater && (coverage === undefined || !availableControlledWaterCaps(config, coverage))) return;
    const cap = tf.controlledWater?.capPercent
      ?? (coverage === undefined ? null : rollControlledWaterCap(config, coverage));
    if (cap === null) return;

    const year = this.gameState.gameYear();
    const delivery: AsteroidDelivery = {
      orderedYear: year,
      waterVolume: effectiveUnits,
      mineralCost,
      arrivalYear: year + config.transitYears,
    };
    this.gameState.commitControlledAsteroid(planetId, delivery,
      cap, config.waterTargetKm3);
  }

  asteroidWaterRemainingCapacity(planetId: string): number {
    const tf = this.gameState.terraforming()[planetId];
    const config = this.lookup.getAsteroidWaterConfig(planetId);
    if (!tf || !config) return 0;
    if (planetId === 'venus' && tf.venusOpeningDecision === 'europa_impact') return 0;
    if (tf.controlledWater) {
      return remainingControlledWater(tf.waterLevelKm3, tf.controlledWater, tf.asteroidDeliveries);
    }
    const coverage = this.gameState.planets()[planetId]?.waterCoveragePercent;
    return coverage !== undefined && availableControlledWaterCaps(config, coverage)
      ? config.waterTargetKm3 - tf.asteroidDeliveries.reduce((sum, delivery) => sum + delivery.waterVolume, 0)
      : 0;
  }

  private checkDysonShadeCoolingComplete(planetId: string): void {
    const tf = this.gameState.terraforming()[planetId];
    const config = this.lookup.getDysonShadeConfig(planetId);
    if (tf && config && (tf.sliderValues['dyson_shade'] ?? 0) >= config.coolingTargetPercent) {
      this.progression.advancePhase(planetId, this.gameState.gameYear());
    }
  }

  private checkAsteroidWaterComplete(planetId: string, year: number): void {
    const tf = this.gameState.terraforming()[planetId];
    const phase = tf && this.lookup.getPhaseData(planetId, tf.currentPhaseId);
    if (tf?.controlledWater && phase && this.lookup.isPhaseActive(tf, phase)
      && phase.choices.some(choice => choice.asteroidWaterConfig) &&
      tf.waterLevelKm3 - tf.controlledWater.initialVolumeKm3 >= tf.controlledWater.targetVolumeKm3) {
      this.progression.advancePhase(planetId, year);
    }
  }
}
