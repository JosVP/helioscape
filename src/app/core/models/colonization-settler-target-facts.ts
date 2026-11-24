import type { SettlerTargetAvailabilityQuery } from './colonization-settler-target-query.model';
import type { PreparedSettlerTarget } from './colonization-settler.model';
import { normalizeSettlementName, validateSettlementName } from '../systems/colonization/settlement-name';
import { isSettlementFocusPermitted } from './colonization-focus.validation';

export function hasSameSettlerTarget(left: PreparedSettlerTarget, right: PreparedSettlerTarget): boolean {
  return left.kind === right.kind && Object.keys(left).every(key =>
    Reflect.get(left, key) === Reflect.get(right, key));
}

/** Only called on completely descriptor-validated data. Validates ALL supplied pending
 * payloads, not merely the selected one. Descent reservations remain independent blockers.
 */
export function hasCoherentSettlerTargetFacts(query: SettlerTargetAvailabilityQuery): boolean {
  const world = query.target.planetId;
  const ids = new Set<string>();
  const locations = new Set<string>();
  const names = new Set<string>();
  const projectIds = new Set<string>();
  const reservationIds = new Set<string>();
  const nameKey = (name: string): string => normalizeSettlementName(name).toLocaleLowerCase();
  for (const record of query.settlements) {
    const location = record.kind === 'ordinary' ? `region:${record.regionId}` : `site:${record.siteId}`;
    if (record.planetId !== world || ids.has(record.id) || locations.has(location) || names.has(nameKey(record.name))) {
      return false;
    }
    ids.add(record.id); locations.add(location); names.add(nameKey(record.name));
    if (query.namePolicy !== null && !validateSettlementName(record.name, query.namePolicy).isValid) return false;
    if (query.focusDefinitions !== null) {
      const focus = query.focusDefinitions.find(item => item.id === record.primaryFocus);
      if (!focus || !isSettlementFocusPermitted(focus, world,
        record.kind === 'ordinary' ? record.environment : 'cloud')) return false;
    }
    if (record.kind === 'cloud' && query.cloudSites !== null
      && !query.cloudSites.some(site => site.id === record.siteId)) return false;
  }
  for (const claim of [...query.pendingOrdinaryProjects, ...query.pendingCloudProjects]) {
    const target = claim.target;
    const name = target.kind === 'ordinary_founding' ? target.settlementName : target.name;
    const location = target.kind === 'ordinary_founding' ? `region:${target.regionId}` : `site:${target.siteId}`;
    if (target.planetId !== world || projectIds.has(target.projectId) || ids.has(target.settlementId)
      || locations.has(location) || names.has(nameKey(name))) return false;
    projectIds.add(target.projectId); ids.add(target.settlementId); locations.add(location); names.add(nameKey(name));
    if (query.namePolicy !== null && !validateSettlementName(name, query.namePolicy).isValid) return false;
    if (query.investmentPresets !== null
      && !query.investmentPresets.some(preset => preset.id === target.investmentPresetId)) return false;
    if (query.focusDefinitions !== null) {
      const focus = query.focusDefinitions.find(item => item.id === target.primaryFocus);
      if (!focus || !isSettlementFocusPermitted(focus, world,
        target.kind === 'ordinary_founding' ? target.environment : 'cloud')) return false;
    }
    if (target.kind === 'cloud_project' && query.cloudSites !== null
      && !query.cloudSites.some(site => site.id === target.siteId && site.allowedFocuses.includes(target.primaryFocus))) {
      return false;
    }
  }
  for (const claim of query.pendingOrdinaryProjects) {
    if (reservationIds.has(claim.reservationId)) return false;
    reservationIds.add(claim.reservationId);
  }
  const permission = query.ordinaryEnvironmentPermission;
  if (permission !== null && (permission.planetId !== world || world === 'mars' && permission.environment !== 'surface')) {
    return false;
  }
  const reach = query.ordinaryReach;
  if (reach === null) return true;
  if (reach.graph.planetId !== world) return false;
  if (permission !== null && !reach.graph.regions.some(region => region.id === permission.regionId)) return false;
  for (const record of query.settlements) {
    const resident = reach.state.residents.find(item => item.id === record.id);
    if (!resident || resident.kind !== record.kind
      || record.kind === 'ordinary' && resident.regionId !== record.regionId) return false;
  }
  if (reach.state.residents.some(resident => (resident.kind === 'ordinary' || resident.kind === 'cloud')
    && !query.settlements.some(record => record.id === resident.id && record.kind === resident.kind))) return false;
  for (const claim of query.pendingOrdinaryProjects) {
    const reservation = reach.state.reservations.find(item => item.id === claim.reservationId);
    if (!reservation || reservation.kind !== 'ordinary_founding' || reservation.planetId !== claim.target.planetId
      || reservation.regionId !== claim.target.regionId) return false;
  }
  return reach.state.reservations.every(reservation => reservation.kind === 'ordinary_descent'
    || query.pendingOrdinaryProjects.some(claim => claim.reservationId === reservation.id));
}