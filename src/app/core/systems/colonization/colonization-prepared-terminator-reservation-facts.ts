import type { PreparedTerminatorReservationQuery } from '../../models/colonization-prepared-terminator-reservation.model';
import type { PreparedTerminatorClaim } from '../../models/colonization-prepared-terminator-claim.model';
import { normalizeSettlementName } from './settlement-name';

export function preparedTerminatorNameKey(name: string): string {
  return normalizeSettlementName(name).toLocaleLowerCase();
}

/** The reference book is supplied whole; unrelated malformed/colliding creation facts reject. */
export function hasCoherentPreparedTerminatorFacts(query: PreparedTerminatorReservationQuery): boolean {
  const pendingCreations = query.references.flatMap(reference => {
    if (reference.phase !== 'pending' || reference.kind === 'terminator_expansion') return [];
    return reference.kind === 'cloud_construction'
      ? [{ id: reference.target.settlementId, name: reference.target.name }]
      : [{ id: reference.claim.cityId, name: reference.claim.name }];
  });
  const ids = [...query.identities.map(identity => identity.id), ...pendingCreations.map(item => item.id)];
  const names = [...query.identities.map(identity => identity.name), ...pendingCreations.map(item => item.name)]
    .map(preparedTerminatorNameKey);
  if (query.city) { ids.push(query.city.id); names.push(preparedTerminatorNameKey(query.city.name)); }
  if (new Set(ids).size !== ids.length || new Set(names).size !== names.length) return false;
  const commissions = query.references.filter(reference => reference.kind === 'terminator_commission');
  if (commissions.length > 1) return false;
  const commission = commissions[0];
  if (commission?.kind === 'terminator_commission') {
    if (commission.phase === 'pending' && query.city !== null) return false;
    if (commission.phase === 'retired' && (!query.city || commission.claim.cityId !== query.city.id
      || commission.claim.name !== query.city.name || commission.claim.routeId !== query.city.routeId
      || commission.claim.claimedYear > query.city.commissionedYear)) return false;
  }
  const owner = query.city ? { cityId: query.city.id, routeId: query.city.routeId,
    year: query.city.commissionedYear } : commission?.kind === 'terminator_commission'
    ? { cityId: commission.claim.cityId, routeId: commission.claim.routeId, year: commission.claim.claimedYear } : null;
  let pending = 0;
  for (const reference of query.references) {
    if (reference.kind === 'cloud_construction') continue;
    if (query.definition && reference.claim.routeId !== query.definition.routeId) return false;
    if (reference.kind === 'terminator_expansion') {
      if (!owner || !hasPreparedTerminatorOwner(reference.claim, owner.cityId, owner.routeId, owner.year)
        || (reference.phase === 'retired' && !query.city)) return false;
      if (reference.phase === 'pending') pending += 1;
    }
  }
  return query.definition === null || pending <= query.definition.maximumExpansionModules
    - (query.city?.expansionModules ?? 0);
}

export function hasPreparedTerminatorOwner(claim: PreparedTerminatorClaim,
  cityId: string, routeId: string, earliestYear: number): boolean {
  return claim.cityId === cityId && claim.routeId === routeId && claim.claimedYear >= earliestYear;
}