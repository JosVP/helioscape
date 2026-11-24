import type { PreparedDescentCandidateQuery, PreparedDescentClaim,
  PreparedDescentDestination } from './colonization-prepared-descent.model';
import type { CloudSettlementRecord } from './colonization-settlement.model';
import { isPopulationCount } from './colonization-contract-validation';

/** Only descriptor-validated, exact-shape records reach these comparisons. */
export function hasSameDescentSource(left: CloudSettlementRecord, right: CloudSettlementRecord): boolean {
  return left.id === right.id && left.kind === right.kind && left.planetId === right.planetId
    && left.name === right.name && left.siteId === right.siteId && left.population === right.population
    && left.foundedYear === right.foundedYear && left.primaryFocus === right.primaryFocus;
}

export function hasSameDescentDestination(left: PreparedDescentDestination,
  right: PreparedDescentDestination): boolean {
  return left.planetId === right.planetId && left.regionId === right.regionId && left.environment === right.environment;
}

export function hasSameDescentClaim(left: PreparedDescentClaim, right: PreparedDescentClaim): boolean {
  return left.kind === right.kind && left.planetId === right.planetId
    && left.reservationId === right.reservationId && left.queriedYear === right.queriedYear
    && left.requestedLandingYear === right.requestedLandingYear
    && hasSameDescentSource(left.source, right.source)
    && hasSameDescentDestination(left.destination, right.destination);
}

/** Complete current local-world identity/date proof. No cloud location becomes land reach. */
export function hasCoherentDescentFacts(query: PreparedDescentCandidateQuery): boolean {
  const ids = new Set<string>();
  const locations = new Set<string>();
  let total = 0;
  for (const record of query.settlements) {
    const location = record.kind === 'ordinary' ? `region:${record.regionId}` : `site:${record.siteId}`;
    if (record.planetId !== 'venus' || record.foundedYear > query.queryYear
      || ids.has(record.id) || locations.has(location)) return false;
    ids.add(record.id); locations.add(location); total += record.population;
    if (!isPopulationCount(total)) return false;
  }
  const latest = query.settlements.find(record => record.id === query.currentCloudRecord.id);
  if (!latest || latest.kind !== 'cloud' || !hasSameDescentSource(latest, query.currentCloudRecord)) return false;
  const sources = new Set<string>();
  const destinations = new Set<string>();
  const reservations = new Set<string>();
  for (const claim of query.pendingDescentClaims) {
    const source = query.settlements.find(record => record.id === claim.source.id);
    if (!source || source.kind !== 'cloud' || !hasSameDescentSource(source, claim.source)
      || claim.queriedYear > query.queryYear || claim.requestedLandingYear < query.queryYear
      || locations.has(`region:${claim.destination.regionId}`)
      || sources.has(source.id) || destinations.has(claim.destination.regionId)
      || reservations.has(claim.reservationId)) return false;
    sources.add(source.id); destinations.add(claim.destination.regionId); reservations.add(claim.reservationId);
  }
  const own = query.ownClaim;
  if (own !== null && (!query.pendingDescentClaims.some(claim => hasSameDescentClaim(claim, own))
    || !hasSameDescentSource(own.source, query.currentCloudRecord)
    || !hasSameDescentDestination(own.destination, query.destination)
    || own.requestedLandingYear !== query.requestedLandingYear)) return false;
  const permission = query.ordinaryEnvironmentPermission;
  if (permission !== null && (permission.planetId !== 'venus' || permission.regionId !== query.destination.regionId
    || permission.environment !== query.destination.environment)) return false;
  const reach = query.ordinaryReach;
  if (reach === null) return true;
  if (reach.graph.planetId !== 'venus') return false;
  // Prove every ordinary/cloud anchor against real current records in BOTH directions.
  for (const record of query.settlements) {
    const resident = reach.state.residents.find(item => item.id === record.id);
    if (!resident || resident.kind !== record.kind || record.kind === 'ordinary'
      && resident.regionId !== record.regionId || record.kind === 'cloud' && resident.regionId != null) return false;
  }
  if (reach.state.residents.some(resident => (resident.kind === 'ordinary' || resident.kind === 'cloud')
    && !query.settlements.some(record => record.id === resident.id && record.kind === resident.kind))) return false;
  for (const claim of query.pendingDescentClaims) {
    const reservation = reach.state.reservations.find(item => item.id === claim.reservationId);
    if (!reservation || reservation.kind !== 'ordinary_descent' || reservation.planetId !== 'venus'
      || reservation.regionId !== claim.destination.regionId) return false;
  }
  return reach.state.reservations.every(reservation => reservation.kind !== 'ordinary_descent'
    || query.pendingDescentClaims.some(claim => claim.reservationId === reservation.id));
}