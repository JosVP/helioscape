import type { AsteroidDelivery, ControlledWaterState } from '@app/core/models/terraforming-state.model';
import { MercuryOverdriveStateFacade } from './mercury-overdrive-state.facade';
import { updateEnvironment } from './planet-state.reducer';
import { controlledWaterSiteBlocker } from '../../systems/terraforming/controlled-water-site-safety';
import type { AsteroidWaterConfig } from '@app/core/models';

export abstract class ControlledWaterStateFacade extends MercuryOverdriveStateFacade {
  startControlledWater(planetId: string, capPercent: number, targetVolumeKm3: number): boolean {
    const state = this._terraforming()[planetId];
    const planet = this._planets()[planetId];
    if (!state || !planet || state.controlledWater
      || controlledWaterSiteBlocker(this.data, this._colonization(), planetId)) return false;
    const controlledWater = prepareControlledWater(planetId, state.venusOpeningDecision,
      state.waterLevelKm3, planet.waterCoveragePercent, capPercent, targetVolumeKm3);
    if (!controlledWater) return false;
    this._terraforming.update(states => ({ ...states,
      [planetId]: { ...state, controlledWater } }));
    return true;
  }

  commitControlledAsteroid(
    planetId: string, delivery: AsteroidDelivery, capPercent: number, targetVolumeKm3: number,
  ): boolean {
    const state = this._terraforming()[planetId];
    const planet = this._planets()[planetId];
    if (!state || !planet || controlledWaterSiteBlocker(this.data, this._colonization(), planetId)) return false;
    let config: AsteroidWaterConfig | undefined;
    try {
      const choices = this.data.getTerraformingPlanet(planetId as 'mars' | 'venus').phases
        .flatMap(phase => phase.choices);
      // NOTE: Match the lookup owner: active water choice first, then authored fallback,
      // including continuing orders after that choice's phase has finished.
      config = (choices.find(choice => choice.asteroidWaterConfig && state.activeChoiceIds.includes(choice.id))
        ?? choices.find(choice => choice.asteroidWaterConfig))?.asteroidWaterConfig;
    } catch { return false; }
    const cost = config ? this.quoteMercuryPayment({
      rareMetals: config.mineralCostPerUnit * delivery.waterVolume,
    }).rareMetals : null;
    const water = state.controlledWater ?? prepareControlledWater(planetId, state.venusOpeningDecision,
      state.waterLevelKm3, planet.waterCoveragePercent, capPercent, targetVolumeKm3);
    if (!water || planetId === 'venus' && state.venusOpeningDecision === 'europa_impact'
      || !Number.isSafeInteger(delivery.waterVolume) || delivery.waterVolume <= 0
      || cost === null || cost !== delivery.mineralCost
      || !Number.isSafeInteger(delivery.mineralCost) || delivery.mineralCost < 0
      || this.mercuryAvailableResources().rareMetals < delivery.mineralCost
      || delivery.waterVolume > remainingControlledWater(state.waterLevelKm3, water, state.asteroidDeliveries)) {
      return false;
    }
    if (!config || !this.payMercuryPayment({
      rareMetals: config.mineralCostPerUnit * delivery.waterVolume,
    }, { commonOre: 0, rareMetals: delivery.mineralCost, polarVolatiles: 0 })) return false;
    this._terraforming.update(states => ({ ...states,
      [planetId]: { ...state, controlledWater: water, asteroidDeliveries: [...state.asteroidDeliveries, delivery] } }));
    return true;
  }

  deliverControlledWater(planetId: string, volume: number): boolean {
    const state = this._terraforming()[planetId];
    const water = state?.controlledWater;
    const planet = this._planets()[planetId];
    if (!state || !water || !planet || !Number.isSafeInteger(volume) || volume <= 0
      || controlledWaterSiteBlocker(this.data, this._colonization(), planetId)) return false;
    const delivered = state.waterLevelKm3 + volume - water.initialVolumeKm3;
    if (delivered > water.targetVolumeKm3) return false;
    this._terraforming.update(states => ({ ...states,
      [planetId]: { ...state, waterLevelKm3: state.waterLevelKm3 + volume } }));
    const coverage = water.initialCoveragePercent +
      (water.capPercent - water.initialCoveragePercent) * delivered / water.targetVolumeKm3;
    this._planets.update(planets => updateEnvironment(planets, planetId, { waterCoveragePercent: coverage }));
    return true;
  }
}

function prepareControlledWater(
  planetId: string, decision: 'wild' | 'europa_impact' | null, volume: number,
  coverage: number | undefined, capPercent: number, targetVolumeKm3: number,
): ControlledWaterState | null {
  if (planetId !== 'mars' && planetId !== 'venus'
    || planetId === 'venus' && decision !== 'wild'
    || !Number.isSafeInteger(capPercent) || capPercent < 0 || capPercent > 100
    || !Number.isSafeInteger(targetVolumeKm3) || targetVolumeKm3 <= 0
    || coverage === undefined || !Number.isFinite(coverage) || coverage < 0 || coverage >= capPercent
    || !Number.isSafeInteger(volume) || volume < 0) return null;
  return { capPercent, initialCoveragePercent: coverage, initialVolumeKm3: volume, targetVolumeKm3 };
}

export function remainingControlledWater(
  deliveredVolume: number, water: ControlledWaterState, pending: readonly AsteroidDelivery[],
): number {
  const committed = deliveredVolume - water.initialVolumeKm3
    + pending.reduce((total, delivery) => total + delivery.waterVolume, 0);
  return Math.max(0, water.targetVolumeKm3 - committed);
}
