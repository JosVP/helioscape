import type { OrdinarySettlementEnvironment } from '@app/core/models';
import type { DataService } from '@app/core/services/data.service';
import type { GameStateService } from '@app/core/services/game-state.service';
import { getOceanGeographyInput } from './colonization-ocean-geography';
import { getTerminatorReservedRouteRegionIds } from './colonization-terminator-route-reservation';
import { getVenusLandingEligibility, type VenusLandingEligibility } from './colonization-venus-landing';

export function readVenusLandingEligibility(data: DataService, gameState: GameStateService,
  regionId: string, environment: OrdinarySettlementEnvironment): VenusLandingEligibility {
  const geography = data.getColonizationPocGeography('venus');
  const state = gameState.colonization().venus;
  const terraforming = gameState.terraforming()['venus'];
  const impacted = gameState.europaState().impacted;
  const terminator = data.getColonizationContractDefinitions().terminator;
  return getVenusLandingEligibility({
    sites: geography.venusLandingSites, regionId, environment,
    ocean: getOceanGeographyInput(data, 'venus', terraforming,
      { planets: gameState.planets(), venusImpactComplete: impacted }),
    access: environment === 'underwater' ? 'marine' : 'surface',
    terraforming, europaImpacted: impacted, completedTechs: gameState.completedTechs(),
    phases: data.getTerraformingPlanet('venus').phases,
    reservedTerminatorRouteRegionIds: getTerminatorReservedRouteRegionIds(
      terminator?.routeRegionIds ?? null, state,
      terraforming?.activeAlwaysAvailableIds.includes('venus_aa_daynight_mirrors') ?? false, impacted),
  });
}
