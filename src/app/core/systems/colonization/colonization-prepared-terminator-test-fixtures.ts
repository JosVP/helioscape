import type { PreparedTerminatorCapacityQuery } from '../../models/colonization-prepared-terminator-capacity.model';
import type { PreparedTerminatorCommissionClaim, PreparedTerminatorExpansionClaim } from '../../models/colonization-prepared-terminator-claim.model';
import type { PreparedProjectReference } from '../../models/colonization-prepared-project-reference.model';
import type { PreparedTerminatorReservationQuery } from '../../models/colonization-prepared-terminator-reservation.model';
import type { TerminatorCityRecord } from '../../models/colonization-site.model';
import type { TerminatorProjectDefinition } from '../../models/colonization-special-project.model';

/** Arbitrary synthetic facts only, not authored D6 data or approved activation values. */
export function syntheticTerminatorDefinition(): TerminatorProjectDefinition {
  const funding = { mercuryCost: { commonOre: 7, rareMetals: 2, polarVolatiles: 1 }, durationYears: 4 };
  return { routeId: 'test-route', unlockConditionId: 'test-unlock', basePopulationCapacity: 100,
    expansionPopulationCapacity: 25, maximumExpansionModules: 3, commissioning: funding, expansion: funding };
}

export function syntheticTerminatorCity(): TerminatorCityRecord {
  return { kind: 'terminator', id: 'test-city', name: 'Test City', planetId: 'venus', routeId: 'test-route',
    population: 100, commissionedYear: 20, expansionModules: 0 };
}

export function syntheticCommission(): PreparedTerminatorCommissionClaim {
  return { kind: 'terminator_commission', funding: 'unfunded', projectId: 'test-commission', cityId: 'test-city',
    name: 'Test City', planetId: 'venus', routeId: 'test-route', claimedYear: 10 };
}

export function syntheticExpansion(projectId = 'test-expansion'): PreparedTerminatorExpansionClaim {
  return { kind: 'terminator_expansion', funding: 'unfunded', projectId, cityId: 'test-city',
    planetId: 'venus', routeId: 'test-route', claimedYear: 25 };
}

export function syntheticCloudReference(): PreparedProjectReference {
  return { kind: 'cloud_construction', phase: 'pending', target: { kind: 'cloud_project', planetId: 'venus',
    projectId: 'test-cloud-project', settlementId: 'test-cloud-settlement', name: 'Test Cloud', siteId: 'test-site',
    primaryFocus: 'city', investmentPresetId: 'basic' } };
}

export function syntheticCapacity(): PreparedTerminatorCapacityQuery {
  return { definition: syntheticTerminatorDefinition(), city: syntheticTerminatorCity(), pendingExpansions: [] };
}

export function syntheticReservation(expansion = false): PreparedTerminatorReservationQuery {
  return { definition: syntheticTerminatorDefinition(), city: expansion ? syntheticTerminatorCity() : null,
    references: [], identities: [], claim: expansion ? syntheticExpansion() : syntheticCommission() };
}