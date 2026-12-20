import type { PocVenusLandingSite } from '@app/core/models/colonization-poc-venus-landing.model';
import type { OrdinarySettlementEnvironment } from '@app/core/models/colonization-settlement.model';
import type { PlanetTerraformingState } from '@app/core/models/terraforming-state.model';
import type { TerraformingPhase } from '@app/core/models/terraforming-phase.model';
import { deriveOceanRegionGeography, type OceanGeographyInput } from './colonization-ocean-geography';

export interface VenusLandingQuery {
  readonly sites: readonly PocVenusLandingSite[] | undefined;
  readonly regionId: string;
  readonly environment: OrdinarySettlementEnvironment;
  readonly access: 'surface' | 'marine';
  readonly terraforming: PlanetTerraformingState | undefined;
  readonly europaImpacted: boolean;
  readonly completedTechs: readonly string[];
  readonly phases: readonly Pick<TerraformingPhase, 'id' | 'order' | 'pathVariant'>[];
  readonly reservedTerminatorRouteRegionIds: readonly string[] | null;
  readonly ocean?: OceanGeographyInput;
}

export type VenusLandingEligibility =
  | { readonly status: 'eligible'; readonly siteId: string }
  | { readonly status: 'blocked'; readonly reason: string };

export function getVenusLandingEligibility(query: VenusLandingQuery): VenusLandingEligibility {
  if (query.ocean) {
    if (!Object.hasOwn(query.ocean.map.oceanHeightBands, query.regionId)) {
      return blocked('We need an authored landing region.');
    }
    const geography = deriveOceanRegionGeography(query.ocean, query.regionId);
    const actual = geography.state === 'submerged' ? 'underwater'
      : geography.state === 'coastal' ? 'coastal' : 'surface';
    const dryCoastalSite = actual === 'coastal' && query.environment === 'surface';
    if (actual !== query.environment && !dryCoastalSite ||
        (query.access === 'marine') !== (actual === 'underwater')) {
      return blocked('This landing site does not match the water currently present.');
    }
    if (actual !== 'underwater' && !geography.safeFromFutureFlooding) {
      return blocked('This site could flood as the ocean grows.');
    }
  }
  if (query.reservedTerminatorRouteRegionIds === null) {
    return blocked('We need the prepared Terminator route regions before landing.');
  }
  if (query.reservedTerminatorRouteRegionIds.includes(query.regionId)) {
    return blocked('This region is reserved for the Terminator route.');
  }
  const terraforming = query.terraforming;
  const decision = terraforming?.venusOpeningDecision;
  if (!terraforming || !decision) return blocked('We need a settled Venus path before landing.');
  const variant = decision === 'wild' ? 'wild_venus' : 'europa_impact';
  if (query.europaImpacted !== (variant === 'europa_impact')) {
    return blocked('Venus has not reached the physical outcome of its selected path.');
  }

  const selectedPhases = query.phases.filter(phase =>
    phase.pathVariant === undefined || phase.pathVariant === variant)
    .slice().sort((left, right) => left.order - right.order);
  const stabilizationIndex = selectedPhases.findIndex(phase => phase.pathVariant === variant);
  const stabilization = selectedPhases[stabilizationIndex];
  if (!stabilization || !terraforming.completedPhaseIds.includes(stabilization.id)) {
    return blocked('We need to finish Venus branch stabilization before landing.');
  }

  if (query.access === 'marine' || query.environment === 'underwater') {
    if (!query.completedTechs.includes('venus_marine_habitats')) {
      return blocked('We need Marine Habitats research before a marine landing.');
    }
  } else {
    if (!query.completedTechs.includes('venus_cloud_settlement_descent')) {
      return blocked('We need Cloud Settlement Descent research before surface landing.');
    }
    if (!query.europaImpacted &&
        !terraforming.activeAlwaysAvailableIds.includes('venus_aa_daynight_mirrors')) {
      return blocked('We need operational day/night mirrors before unspun surface landing.');
    }
  }

  const site = query.sites?.find(item => item.regionId === query.regionId &&
    item.environment === query.environment);
  const path = site?.paths.find(item => item.variant === variant);
  const expectedPhaseIds = selectedPhases.slice(stabilizationIndex).map(phase => phase.id);
  if (!site || !path || path.stabilizationPhaseId !== stabilization.id ||
      path.phases.length !== expectedPhaseIds.length ||
      path.phases.some((phase, index) => phase.phaseId !== expectedPhaseIds[index] ||
        !phase.safe || phase.environment !== query.environment ||
        query.environment !== 'surface' && !phase.localWaterPresent)) {
    return blocked('We need an authored safe landing site for this Venus path and environment.');
  }
  return { status: 'eligible', siteId: site.id };
}

function blocked(reason: string): VenusLandingEligibility {
  return { status: 'blocked', reason };
}
