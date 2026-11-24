import type { PreparedTerminatorReservationResult } from '../../models/colonization-prepared-terminator-reservation.model';
import type { PreparedProjectReference } from '../../models/colonization-prepared-project-reference.model';
import { isPreparedTerminatorReservationQuery } from '../../models/colonization-prepared-terminator-reservation.validation';
import { getPreparedProjectReferenceId } from '../../models/colonization-prepared-project-reference.validation';
import { hasSamePreparedTerminatorClaim } from '../../models/colonization-prepared-terminator-claim.validation';
import { freezeColonizationContracts } from '../../services/data/colonization-contract-freeze';
import { hasCoherentPreparedTerminatorFacts, hasPreparedTerminatorOwner,
  preparedTerminatorNameKey } from './colonization-prepared-terminator-reservation-facts';

export function reservePreparedTerminatorCommission(input: unknown): PreparedTerminatorReservationResult {
  return reserve(input, 'terminator_commission');
}

export function reservePreparedTerminatorExpansion(input: unknown): PreparedTerminatorReservationResult {
  return reserve(input, 'terminator_expansion');
}

function reserve(input: unknown, kind: 'terminator_commission' | 'terminator_expansion'): PreparedTerminatorReservationResult {
  if (!isPreparedTerminatorReservationQuery(input) || input.claim.kind !== kind
    || !hasCoherentPreparedTerminatorFacts(input)) return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  const claim = input.claim;
  const own = input.references.find(reference => getPreparedProjectReferenceId(reference) === claim.projectId);
  const replay = own && own.kind !== 'cloud_construction' && own.phase === 'pending'
    && hasSamePreparedTerminatorClaim(own.claim, claim);
  if (own && !replay) return Object.freeze({ status: 'blocked', reason: 'duplicate_project' });
  if (input.definition === null) return Object.freeze({ status: 'approval_required', reason: 'terminator_definition' });
  if (claim.routeId !== input.definition.routeId) return Object.freeze({ status: 'blocked', reason: 'owner_mismatch' });
  if (claim.kind === 'terminator_commission') {
    if (input.city || input.references.some(reference => reference.kind === 'terminator_commission'
      && reference !== own)) return Object.freeze({ status: 'blocked', reason: 'unique_city' });
    const targets = input.references.flatMap(reference => reference.kind === 'cloud_construction'
      ? [{ id: reference.target.settlementId, name: reference.target.name }] : []);
    if ([...input.identities, ...targets].some(identity => identity.id === claim.cityId)) {
      return Object.freeze({ status: 'blocked', reason: 'duplicate_identity' });
    }
    if ([...input.identities, ...targets].some(identity =>
      preparedTerminatorNameKey(identity.name) === preparedTerminatorNameKey(claim.name))) {
      return Object.freeze({ status: 'blocked', reason: 'duplicate_name' });
    }
  } else {
    const initial = input.references.find(reference => reference.kind === 'terminator_commission' && reference.phase === 'pending');
    const owner = input.city ? { cityId: input.city.id, routeId: input.city.routeId, year: input.city.commissionedYear }
      : initial?.kind === 'terminator_commission' ? { cityId: initial.claim.cityId,
          routeId: initial.claim.routeId, year: initial.claim.claimedYear } : null;
    if (!owner || !hasPreparedTerminatorOwner(claim, owner.cityId, owner.routeId, owner.year)) {
      return Object.freeze({ status: 'blocked', reason: 'owner_mismatch' });
    }
    const pending = input.references.filter(reference => reference.kind === 'terminator_expansion'
      && reference.phase === 'pending' && reference !== own).length;
    if (pending >= input.definition.maximumExpansionModules - (input.city?.expansionModules ?? 0)) {
      return Object.freeze({ status: 'blocked', reason: 'module_limit' });
    }
  }
  const reference: PreparedProjectReference = claim.kind === 'terminator_commission'
    ? { kind: claim.kind, phase: 'pending', claim } : { kind: claim.kind, phase: 'pending', claim };
  return freezeColonizationContracts({ status: 'proposed', funding: 'unfunded', changed: !replay,
    references: structuredClone(replay ? input.references : [...input.references, reference]) });
}