import type { CloudSettlementConfig, CloudSettlementOperatingState, PlanetTerraformingState,
  RegionCoordinates, RegionalOrCloudSettlementRecord, TerminatorCityRecord } from '@app/core/models';
import type { PreparedAtmosphericSiteDefinition }
  from '@app/core/models/colonization-prepared-atmospheric-site.model';
import type { PocVenusVisuals } from '@app/core/models/colonization-poc-venus-visual.model';
import type { ColonizationMarkerView } from './orrery-colonization-marker.model';
import { assignProvisionalCloudSites, getProvisionalCloudMarkerRadius, getProvisionalTerminatorPosition,
  PROVISIONAL_TERMINATOR_ROUTE_RADIUS }
  from './orrery-venus-provisional-visuals';

interface Projection {
  readonly xPercent: number;
  readonly yPercent: number;
  readonly visible: boolean;
}

export function getProvisionalVenusMarkerViews(visuals: PocVenusVisuals | null,
  sites: readonly PreparedAtmosphericSiteDefinition[],
  settlements: readonly RegionalOrCloudSettlementRecord[], terminatorCities: readonly TerminatorCityRecord[],
  operatingStates: Readonly<Record<string, CloudSettlementOperatingState>>, config: CloudSettlementConfig,
  terraforming: PlanetTerraformingState | undefined, gameYear: number, solarDay: number,
  selectedId: string | null, project: (coordinates: RegionCoordinates, radius: number) => Projection):
  ColonizationMarkerView[] {
  const clouds = assignProvisionalCloudSites(sites, settlements).flatMap(({ settlement, site }) => {
    const radius = getProvisionalCloudMarkerRadius(settlement, gameYear, terraforming, config,
      operatingStates[settlement.id]);
    return marker(settlement, [site.position.longitudeDegrees, site.position.latitudeDegrees],
      radius, selectedId, project);
  });
  const terminators = terminatorCities.filter(city => city.planetId === 'venus')
    .flatMap(city => {
      if (!visuals) throw new Error('Provisional Venus Terminator route is required');
      return marker(city, getProvisionalTerminatorPosition(visuals.terminatorRoute, gameYear,
        city.commissionedYear, solarDay), PROVISIONAL_TERMINATOR_ROUTE_RADIUS, selectedId, project);
    });
  return [...clouds, ...terminators];
}

function marker(city: RegionalOrCloudSettlementRecord | TerminatorCityRecord,
  position: readonly [number, number], radius: number,
  selectedId: string | null, project: (coordinates: RegionCoordinates, radius: number) => Projection):
  ColonizationMarkerView[] {
  const projection = project({ latitude: position[1], longitude: position[0] }, radius);
  if (!projection.visible) return [];
  const terminator = city.kind === 'terminator';
  return [{ regionId: null, settlementId: city.id, label: city.name,
    ariaLabel: `${city.name}, Venus ${terminator ? 'Terminator city' : 'cloud settlement'}, provisional visual position. Select settlement.`,
    kind: terminator ? 'terminator-city' : 'cloud-settlement',
    xPercent: projection.xPercent, yPercent: projection.yPercent,
    selected: selectedId === city.id, populationScale: 1, stage: null,
    roleIcons: [], projectionOverlay: null }];
}
