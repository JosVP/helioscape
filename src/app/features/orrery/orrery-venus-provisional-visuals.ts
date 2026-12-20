import type { CloudSettlementConfig, CloudSettlementOperatingState, CloudSettlementRecord,
  PlanetTerraformingState, RegionalOrCloudSettlementRecord } from '@app/core/models';
import type { PreparedAtmosphericSiteDefinition }
  from '@app/core/models/colonization-prepared-atmospheric-site.model';
import type { PocVenusVisuals } from '@app/core/models/colonization-poc-venus-visual.model';
import type { GeographicPosition } from '@app/core/models/colonization-geometry.model';
import { getCloudSettlementAltitudeKm } from '@app/core/systems/colonization/cloud-settlement-altitude';

export const PROVISIONAL_TERMINATOR_ROUTE_RADIUS = 1.018;

export interface ProvisionalCloudAssignment {
  readonly settlement: CloudSettlementRecord;
  readonly site: PreparedAtmosphericSiteDefinition;
}

export function getProvisionalCloudMarkerRadius(settlement: CloudSettlementRecord, year: number,
  terraforming: PlanetTerraformingState | undefined, config: CloudSettlementConfig,
  operatingState?: CloudSettlementOperatingState): number {
  const altitude = getCloudSettlementAltitudeKm(settlement, year, terraforming, config, operatingState);
  return 1.24 + Math.max(0, altitude) / 625;
}

/** Match provisional display geometry to the saved site's stable identity. */
export function assignProvisionalCloudSites(sites: readonly PreparedAtmosphericSiteDefinition[],
  settlements: readonly RegionalOrCloudSettlementRecord[]): readonly ProvisionalCloudAssignment[] {
  const sitesById = new Map(sites.map(site => [site.definition.id, site]));
  if (sitesById.size !== sites.length) throw new Error('Duplicate provisional Venus cloud site');
  const assignedSiteIds = new Set<string>();
  const assignments: ProvisionalCloudAssignment[] = [];
  for (const settlement of settlements) {
    if (settlement.kind !== 'cloud') continue;
    const site = sitesById.get(settlement.siteId);
    if (!site) throw new Error(`Unknown provisional Venus cloud site: ${settlement.siteId}`);
    if (assignedSiteIds.has(settlement.siteId)) {
      throw new Error(`Provisional Venus cloud site is already occupied: ${settlement.siteId}`);
    }
    assignedSiteIds.add(settlement.siteId);
    assignments.push({ settlement, site });
  }
  return assignments;
}

export function getProvisionalTerminatorPosition(route: readonly GeographicPosition[],
  gameYear: number, commissionedYear: number, solarDayEarthDays: number): GeographicPosition {
  if (!Number.isFinite(gameYear) || !Number.isFinite(commissionedYear) ||
      !Number.isFinite(solarDayEarthDays) || solarDayEarthDays <= 0) {
    throw new RangeError('Invalid provisional Terminator timing');
  }
  const cycleYears = solarDayEarthDays / 365.25;
  const fraction = ((gameYear - commissionedYear) / cycleYears % 1 + 1) % 1;
  const longitude = -180 + fraction * 360;
  const end = route.findIndex((point, index) => index > 0 && point[0] >= longitude);
  if (end < 1) throw new Error('Provisional Terminator route does not cover longitude');
  const before = route[end - 1], after = route[end];
  if (!before || !after) throw new Error('Provisional Terminator route is incomplete');
  const amount = (longitude - before[0]) / (after[0] - before[0]);
  return [longitude, before[1] + (after[1] - before[1]) * amount];
}
