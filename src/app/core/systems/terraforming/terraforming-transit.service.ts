import { Injectable, inject } from '@angular/core';
import type { AsteroidDelivery, DysonShadeOrder, TerraformingPlanetId } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingCostService } from './terraforming-cost.service';
import { TerraformingLookupService } from './terraforming-lookup.service';
import { TerraformingProgressionService } from './terraforming-progression.service';

@Injectable({ providedIn: 'root' })
export class TerraformingTransitService {
  private readonly gameState = inject(GameStateService);
  private readonly lookup = inject(TerraformingLookupService);
  private readonly costs = inject(TerraformingCostService);
  private readonly progression = inject(TerraformingProgressionService);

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
    for (const delivery of arrivedWater) {
      this.gameState.applyAsteroidArrival(planetId, delivery.waterVolume);
      this.updateWaterCoverage(planetId);
    }
    if (arrivedWater.length > 0) {
      this.gameState.removeAsteroidArrivals(planetId, year);
      this.checkAsteroidWaterComplete(planetId);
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
    if (!tf || !config) return;

    const remaining = this.asteroidWaterRemainingCapacity(planetId);
    if (remaining <= 0) return;

    const effectiveUnits = Math.min(units, remaining);
    const mineralCost = config.mineralCostPerUnit * effectiveUnits;
    if (!this.costs.canAffordCost({ rareMetals: mineralCost })) return;
    this.costs.deductCost({ rareMetals: mineralCost });

    const year = this.gameState.gameYear();
    const delivery: AsteroidDelivery = {
      orderedYear: year,
      waterVolume: effectiveUnits,
      mineralCost,
      arrivalYear: year + config.transitYears,
    };
    this.gameState.queueAsteroidDelivery(planetId, delivery);
  }

  asteroidWaterRemainingCapacity(planetId: string): number {
    const tf = this.gameState.terraforming()[planetId];
    const config = this.lookup.getAsteroidWaterConfig(planetId);
    if (!tf || !config) return 0;
    const committed = tf.waterLevelKm3 + tf.asteroidDeliveries.reduce((sum, delivery) => sum + delivery.waterVolume, 0);
    return Math.max(0, config.waterCapKm3 - committed);
  }

  private checkDysonShadeCoolingComplete(planetId: string): void {
    const tf = this.gameState.terraforming()[planetId];
    const config = this.lookup.getDysonShadeConfig(planetId);
    if (tf && config && (tf.sliderValues['dyson_shade'] ?? 0) >= config.coolingTargetPercent) {
      this.progression.advancePhase(planetId, this.gameState.gameYear());
    }
  }

  private checkAsteroidWaterComplete(planetId: string): void {
    const tf = this.gameState.terraforming()[planetId];
    const config = this.lookup.getAsteroidWaterConfig(planetId);
    if (tf && config && tf.waterLevelKm3 >= config.waterTargetKm3) {
      this.progression.advancePhase(planetId, this.gameState.gameYear());
    }
  }

  private updateWaterCoverage(planetId: string): void {
    const state = this.gameState.terraforming()[planetId];
    const config = this.lookup.getAsteroidWaterConfig(planetId);
    if (!state || !config?.waterCoveragePercentAtTarget || config.waterTargetKm3 <= 0) return;
    const coverage = config.waterCoveragePercentAtTarget *
      Math.min(1, state.waterLevelKm3 / config.waterTargetKm3);
    this.gameState.updatePlanetEnvironment(planetId, { waterCoveragePercent: coverage });
  }
}
