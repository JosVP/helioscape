import { Injectable, computed, inject } from '@angular/core';
import type {
  SettlementDevelopmentStage, SettlementState, VenusSettlementTransitionState,
  VenusTransitionCapability, VenusTransitionEvaluation, VenusTransitionPath,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { canAffordResources } from './colonization-economy';
import { projectionMatchesPath } from './colonization-projection';
import { TerraformingLookupService } from '../terraforming/terraforming-lookup.service';
import { getTransitionProgress } from './venus-transition-visuals';

const STAGE_ORDER: Readonly<Record<SettlementDevelopmentStage, number>> = {
  pioneer: 0, established: 1, developed: 2, highly_developed: 3,
};

@Injectable({ providedIn: 'root' })
export class VenusSettlementTransitionService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly lookup = inject(TerraformingLookupService);

  readonly settlements = computed(() => Object.values(
    this.gameState.colonization().venus?.settlements ?? {}));
  readonly largestCity = computed(() => this.settlements().reduce<SettlementState | null>(
    (largest, city) => !largest || city.population > largest.population ? city : largest, null));

  capabilities(): readonly VenusTransitionCapability[] {
    return this.data.getColonizationPlanet('venus').cloudSettlements?.transitionCapabilities ?? [];
  }

  evaluate(cityId: string, path: VenusTransitionPath,
    destinationRegionId: string | null): VenusTransitionEvaluation | null {
    const capability = this.capabilities().find((item) => item.path === path);
    if (!capability) return null;
    const city = this.gameState.colonization().venus.settlements[cityId];
    const reasons: string[] = [];
    const destinationRequired = path === 'terrestrial' || path === 'marine';
    const region = destinationRegionId
      ? this.data.getColonizationRegion('venus', destinationRegionId) : undefined;
    if (!city || city.type !== 'cloud' || city.transitionState?.status === 'completed' ||
        city.transitionState?.status === 'committed') {
      reasons.push('Only an untransformed cloud settlement can choose this future.');
    }
    if (city && STAGE_ORDER[city.developmentStage] < STAGE_ORDER.established) {
      reasons.push('City must reach established development.');
    }
    if (destinationRequired && !region) reasons.push('Select a valid Venus destination region.');
    if (region && this.regionOccupied(region.id, cityId)) reasons.push('Destination is already occupied.');
    const plannable = reasons.length === 0 && this.hasCompatibleProjection(capability, region?.id ?? null);
    if (!plannable && region && !reasons.includes('Destination is already occupied.')) {
      reasons.push('Destination has no compatible projection on this Venus path.');
    }
    if (!plannable) return { isPlannable: false, isExecutable: false, reasons, capability };
    this.addExecutionReasons(city, capability, region?.id ?? null, reasons);
    return { isPlannable: true, isExecutable: reasons.length === 0, reasons, capability };
  }

  plan(cityId: string, path: VenusTransitionPath, destinationRegionId: string | null): boolean {
    const evaluation = this.evaluate(cityId, path, destinationRegionId);
    if (!evaluation?.isPlannable) return false;
    this.gameState.planVenusSettlementTransition(cityId, {
      capabilityId: evaluation.capability.id, path, status: 'planned', destinationRegionId,
      committedYear: null, completionYear: null, completedYear: null,
      cost: evaluation.capability.cost,
    });
    return true;
  }

  confirm(cityId: string): boolean {
    const city = this.gameState.colonization().venus.settlements[cityId];
    const planned = city?.transitionState;
    if (!city || planned?.status !== 'planned') return false;
    const evaluation = this.evaluate(cityId, planned.path, planned.destinationRegionId);
    if (!evaluation?.isExecutable) return false;
    const year = this.gameState.gameYear();
    const transition: VenusSettlementTransitionState = { ...planned, status: 'committed',
      committedYear: year, completionYear: year + evaluation.capability.durationYears,
      completedYear: null, cost: evaluation.capability.cost };
    return this.gameState.commitVenusSettlementTransition(cityId, transition);
  }

  progress(city: SettlementState): number | null {
    return getTransitionProgress(city, this.gameState.gameYear());
  }

  private addExecutionReasons(city: SettlementState | undefined,
    capability: VenusTransitionCapability, regionId: string | null, reasons: string[]): void {
    const tf = this.gameState.terraforming()['venus'];
    const planet = this.gameState.planets()['venus'];
    const completed = this.gameState.completedTechs();
    capability.requiredTechIds.filter((id) => !completed.includes(id))
      .forEach((id) => reasons.push(`Research required: ${id}.`));
    capability.requiredChoiceIds.filter((id) => !tf?.activeChoiceIds.includes(id))
      .forEach((id) => reasons.push(`Terraforming choice required: ${id}.`));
    if (capability.requiredOpeningDecision &&
        tf?.venusOpeningDecision !== capability.requiredOpeningDecision) {
      reasons.push(`Requires ${capability.requiredOpeningDecision.replace('_', ' ')} Venus.`);
    }
    if ((planet?.waterCoveragePercent ?? 0) < capability.minimumOceanCoveragePercent) {
      reasons.push(`Ocean coverage must reach ${capability.minimumOceanCoveragePercent}%.`);
    }
    if (capability.minimumSolarDayEarthDays !== undefined &&
        (planet?.solarDayEarthDays ?? 0) < capability.minimumSolarDayEarthDays) {
      reasons.push('Venus rotates too quickly for terminator mobility.');
    }
    if (regionId && !this.currentProjectionMeets(capability, regionId)) {
      reasons.push('Planned region is not yet viable.');
    }
    if (city && this.gameState.colonization().venus.commitments.some(
      (item) => item.settlementId === city.id)) reasons.push('Finish current city investment first.');
    if (capability.maximumInstances !== undefined) {
      const count = this.settlements().filter((item) => item.type === capability.targetType ||
        (item.transitionState?.path === capability.path &&
          item.transitionState.status === 'committed')).length;
      if (count >= capability.maximumInstances) reasons.push('Settlement-type limit reached.');
    }
    if (!canAffordResources(this.gameState.mercuryAvailableResources(), capability.cost)) {
      reasons.push('Mercury lacks transition materials.');
    }
  }

  private currentProjectionMeets(capability: VenusTransitionCapability, regionId: string): boolean {
    const tf = this.gameState.terraforming()['venus'];
    const variant = tf ? this.lookup.resolveVariant(tf) : 'default';
    const projection = this.data.getColonizationRegion('venus', regionId)?.projections.find((item) =>
      item.phaseId === tf?.currentPhaseId && projectionMatchesPath(item.pathVariant, variant));
    return !!projection && capability.allowedSurfaceStates.includes(
      projection.surfaceState as 'land' | 'coastal' | 'submerged') &&
      projection.habitabilityStars >= capability.minimumHabitabilityStars &&
      !projection.flags.includes('surface-hostile');
  }

  private hasCompatibleProjection(capability: VenusTransitionCapability,
    regionId: string | null): boolean {
    if (capability.allowedSurfaceStates.length === 0) return true;
    const tf = this.gameState.terraforming()['venus'];
    const variant = tf ? this.lookup.resolveVariant(tf) : 'default';
    return !!regionId && (this.data.getColonizationRegion('venus', regionId)?.projections.some((item) =>
      projectionMatchesPath(item.pathVariant, variant) && capability.allowedSurfaceStates.includes(
        item.surfaceState as 'land' | 'coastal' | 'submerged') &&
      item.habitabilityStars >= capability.minimumHabitabilityStars) ?? false);
  }

  private regionOccupied(regionId: string, cityId: string): boolean {
    return this.settlements().some((item) => item.id !== cityId &&
      (item.regionId === regionId || item.plannedRegionId === regionId));
  }
}
