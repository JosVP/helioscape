import { Injectable, computed, inject } from '@angular/core';
import type {
  SettlementDevelopmentStage, RegionalOrCloudSettlementRecord, VenusSettlementTransitionState,
  VenusTransitionCapability, VenusTransitionEvaluation, VenusTransitionPath,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { getTransitionProgress } from './venus-transition-visuals';
import { getColonizationSettlementRegionId } from './colonization-settlement-read';
import { getCurrentOrdinaryRegionEligibility } from './colonization-current-reach';
import { evaluateVenusTransitionLanding, getVenusTransitionExecutionReasons } from './venus-transition-execution-policy';
import type { RegionFoundingBlockedReason, RegionReachGraph } from '../../models/colonization-reach.model';

@Injectable({ providedIn: 'root' })
export class VenusSettlementTransitionService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);

  readonly settlements = computed(() => Object.values(
    this.gameState.colonization().venus?.settlements ?? {}));
  readonly largestCity = computed(() => this.settlements().reduce<RegionalOrCloudSettlementRecord | null>(
    (largest, city) => !largest || city.population > largest.population ? city : largest, null));

  capabilities(): readonly VenusTransitionCapability[] {
    return this.data.getColonizationPlanet('venus').cloudSettlements?.transitionCapabilities
      .map(capability => ({ ...capability, cost: this.gameState.quoteMercuryPayment(capability.cost) })) ?? [];
  }

  evaluate(cityId: string, path: VenusTransitionPath,
    destinationRegionId: string | null): VenusTransitionEvaluation | null {
    const capability = this.capabilities().find((item) => item.path === path);
    if (!capability) return null;
    const venusState = this.gameState.colonization().venus;
    const city = venusState.settlements[cityId];
    const transition = venusState.venusTransitions[cityId];
    const reasons: string[] = [];
    const destinationRequired = path === 'terrestrial' || path === 'marine';
    const region = destinationRegionId
      ? this.data.getColonizationRegion('venus', destinationRegionId) : undefined;
    let reachBlockReason: RegionFoundingBlockedReason | 'environment_ineligible' | undefined;
    if (!city || city.kind !== 'cloud' || transition?.status === 'completed' ||
        transition?.status === 'committed') {
      reasons.push('Only an untransformed cloud settlement can choose this future.');
    }
    if (destinationRequired && !region) reasons.push('Select a valid Venus destination region.');
    if (region && this.regionOccupied(region.id, cityId)) reasons.push('Destination is already occupied.');
    if (destinationRequired && region) {
      const eligibility = getCurrentOrdinaryRegionEligibility(this.venusReachGraph(),
        venusState, region.id, cityId);
      if (!eligibility.eligible) {
        reachBlockReason = eligibility.reason;
        reasons.push(reachBlockReason === 'pending_network_root'
          ? 'Another pending project already reserves the first surface network root.'
          : reachBlockReason === 'unreachable'
            ? 'Destination is outside the two-step surface settlement network.'
            : 'Destination cannot be reserved for this settlement.');
      }
    }
    const terraforming = this.gameState.terraforming()['venus'];
    const europaImpacted = this.gameState.europaState().impacted;
    const completedTechs = this.gameState.completedTechs();
    const landing = destinationRequired && region
      ? evaluateVenusTransitionLanding({ capability, destinationRegionId: region.id,
        data: this.data, terraforming, europaImpacted, completedTechs, venusState,
        planet: this.gameState.planets()['venus'] })
      : null;
    if (landing?.status === 'blocked') reasons.push(landing.reason);
    const plannable = reasons.length === 0 && (!destinationRequired || landing?.status === 'eligible');
    const destinationEnvironment = landing?.status === 'eligible' ? landing.environment : null;
    if (!plannable) return { isPlannable: false, isExecutable: false, reasons, capability,
      destinationEnvironment, ...(reachBlockReason ? { reachBlockReason } : {}) };
    reasons.push(...getVenusTransitionExecutionReasons({
      capability, settlementId: cityId, settlement: city, state: venusState,
      destinationRegionId: region?.id ?? null, destinationEnvironment, data: this.data,
      terraforming, planet: this.gameState.planets()['venus'], completedTechs, europaImpacted,
      availableResources: this.gameState.mercuryAvailableResources(),
    }));
    return { isPlannable: true, isExecutable: reasons.length === 0, reasons, capability,
      destinationEnvironment, ...(reachBlockReason ? { reachBlockReason } : {}) };
  }

  plan(cityId: string, path: VenusTransitionPath, destinationRegionId: string | null): boolean {
    const evaluation = this.evaluate(cityId, path, destinationRegionId);
    if (!evaluation?.isPlannable) return false;
    return this.gameState.planVenusSettlementTransition(cityId, {
      capabilityId: evaluation.capability.id, path, status: 'planned', destinationRegionId,
      destinationEnvironment: evaluation.destinationEnvironment,
      committedYear: null, completionYear: null, completedYear: null,
      cost: evaluation.capability.cost,
    });
  }

  confirm(cityId: string): boolean {
    const city = this.gameState.colonization().venus.settlements[cityId];
    const planned = this.gameState.colonization().venus.venusTransitions[cityId];
    if (!city || planned?.status !== 'planned') return false;
    const evaluation = this.evaluate(cityId, planned.path, planned.destinationRegionId);
    if (!evaluation?.isExecutable) return false;
    const year = this.gameState.gameYear();
    const transition: VenusSettlementTransitionState = { ...planned, status: 'committed',
      committedYear: year, completionYear: year + evaluation.capability.durationYears,
      completedYear: null, cost: evaluation.capability.cost };
    return this.gameState.commitVenusSettlementTransition(cityId, transition);
  }

  progress(city: RegionalOrCloudSettlementRecord): number | null {
    return getTransitionProgress(this.gameState.colonization().venus.venusTransitions[city.id],
      this.gameState.gameYear());
  }

  private regionOccupied(regionId: string, cityId: string): boolean {
    const transitions = this.gameState.colonization().venus.venusTransitions;
    return this.settlements().some((item) => item.id !== cityId &&
      (getColonizationSettlementRegionId(item) === regionId ||
       transitions[item.id]?.destinationRegionId === regionId));
  }

  private venusReachGraph(): RegionReachGraph {
    const map = this.data.getColonizationPocGeography('venus');
    return { planetId: map.planetId, regions: map.regions };
  }
}
