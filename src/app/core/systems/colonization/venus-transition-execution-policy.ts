import type {
  OrdinarySettlementEnvironment, PlanetColonizationState, PlanetState, PlanetTerraformingState,
  RegionalOrCloudSettlementRecord, ResourceStore, VenusTransitionCapability,
} from '@app/core/models';
import type { DataService } from '@app/core/services/data.service';
import { canAffordResources } from './colonization-economy';
import { getCurrentColonizationProjection } from './colonization-service-lookups';
import { getVenusLandingEligibility } from './colonization-venus-landing';
import { getTerminatorReservedRouteRegionIds } from './colonization-terminator-route-reservation';
import { getOceanGeographyInput } from './colonization-ocean-geography';

export type VenusTransitionLanding =
  | { readonly status: 'eligible'; readonly environment: OrdinarySettlementEnvironment; readonly siteId: string }
  | { readonly status: 'blocked'; readonly reason: string };

export interface VenusTransitionExecutionInput {
  readonly capability: VenusTransitionCapability;
  readonly destinationEnvironment: OrdinarySettlementEnvironment | null;
  readonly settlementId: string;
  readonly settlement: RegionalOrCloudSettlementRecord | undefined;
  readonly state: PlanetColonizationState;
  readonly destinationRegionId: string | null;
  readonly data: DataService;
  readonly terraforming: PlanetTerraformingState | undefined;
  readonly planet: PlanetState | undefined;
  readonly completedTechs: readonly string[];
  readonly europaImpacted: boolean;
  readonly availableResources: Readonly<ResourceStore>;
}

export function evaluateVenusTransitionLanding(input: {
  readonly capability: VenusTransitionCapability;
  readonly destinationRegionId: string | null;
  readonly data: DataService;
  readonly terraforming: PlanetTerraformingState | undefined;
  readonly europaImpacted: boolean;
  readonly completedTechs: readonly string[];
  readonly venusState: PlanetColonizationState;
  readonly planet: PlanetState | undefined;
  readonly destinationEnvironment?: OrdinarySettlementEnvironment | null;
}): VenusTransitionLanding {
  if (input.destinationRegionId === null) {
    return { status: 'blocked', reason: 'Select a valid Venus destination region.' };
  }
  if (!input.planet) return { status: 'blocked', reason: 'Venus environment is unavailable.' };
  const ocean = getOceanGeographyInput(input.data, 'venus', input.terraforming,
    { planets: { venus: input.planet }, venusImpactComplete: input.europaImpacted });
  const projection = getCurrentColonizationProjection(input.data, input.terraforming,
    'venus', input.destinationRegionId, ocean);
  if (!projection || !isLandingSurfaceState(projection.surfaceState) ||
      !input.capability.allowedSurfaceStates.includes(projection.surfaceState)) {
    return { status: 'blocked', reason: 'Destination has no compatible projection on this Venus path.' };
  }
  const environment: OrdinarySettlementEnvironment = input.capability.path === 'marine'
    ? 'underwater' : projection.surfaceState === 'coastal' && input.destinationEnvironment !== 'surface'
      ? 'coastal' : 'surface';
  const map = input.data.getColonizationPocGeography('venus');
  const terminator = input.data.getColonizationContractDefinitions().terminator;
  const eligibility = getVenusLandingEligibility({
    sites: map.venusLandingSites, regionId: input.destinationRegionId, environment,
    ocean,
    access: input.capability.path === 'marine' ? 'marine' : 'surface',
    terraforming: input.terraforming, europaImpacted: input.europaImpacted,
    completedTechs: input.completedTechs,
    phases: input.data.getTerraformingPlanet('venus').phases,
    reservedTerminatorRouteRegionIds: getTerminatorReservedRouteRegionIds(
      terminator?.routeRegionIds ?? null, input.venusState,
      input.terraforming?.activeAlwaysAvailableIds.includes('venus_aa_daynight_mirrors') ?? false,
      input.europaImpacted),
  });
  return eligibility.status === 'eligible'
    ? { status: 'eligible', environment, siteId: eligibility.siteId }
    : eligibility;
}

export function getVenusTransitionExecutionReasons(
  input: VenusTransitionExecutionInput,
): string[] {
  const { capability, settlementId, state } = input;
  const reasons: string[] = [];
  capability.requiredTechIds.filter((id) => !input.completedTechs.includes(id))
    .forEach((id) => reasons.push(`Research required: ${id}.`));
  capability.requiredChoiceIds.filter((id) => !input.terraforming?.activeChoiceIds.includes(id))
    .forEach((id) => reasons.push(`Terraforming choice required: ${id}.`));
  if (capability.path !== 'remain_aloft') {
    const landing = evaluateVenusTransitionLanding({
      capability, destinationRegionId: input.destinationRegionId, data: input.data,
      terraforming: input.terraforming, europaImpacted: input.europaImpacted,
      completedTechs: input.completedTechs, venusState: input.state, planet: input.planet,
      destinationEnvironment: input.destinationEnvironment,
    });
    if (landing.status === 'blocked') reasons.push(landing.reason);
    else if (landing.environment !== input.destinationEnvironment) {
      reasons.push('Destination environment changed after this landing was planned.');
    }
  }
  if (state.commitments.some((item) => item.settlementId === settlementId)) {
    reasons.push('Finish current city investment first.');
  }
  if (!canAffordResources(input.availableResources, capability.cost)) {
    reasons.push('Mercury lacks transition materials.');
  }
  return reasons;
}

function isLandingSurfaceState(value: string): value is 'land' | 'coastal' | 'submerged' {
  return value === 'land' || value === 'coastal' || value === 'submerged';
}
