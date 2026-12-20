import type { PreparedTerminatorCapacityQuery } from '../../models/colonization-prepared-terminator-capacity.model';
import type { PreparedTerminatorCommissionClaim, PreparedTerminatorExpansionClaim } from '../../models/colonization-prepared-terminator-claim.model';
import type { PreparedProjectReference } from '../../models/colonization-prepared-project-reference.model';
import type { PreparedTerminatorReservationQuery } from '../../models/colonization-prepared-terminator-reservation.model';
import type { TerminatorCityRecord } from '../../models/colonization-site.model';
import { createTerminatorPropulsionState } from './terminator-propulsion.reducer';
import type { TerminatorProjectDefinition } from '../../models/colonization-special-project.model';

/** Arbitrary synthetic facts only, not authored D6 data or approved activation values. */
export function syntheticTerminatorDefinition(): TerminatorProjectDefinition {
  const packageFunding = [
    { id: 'route_propulsion', componentId: 'route', displayName: 'Test Route',
      description: 'Test route component.', mercuryCost: { commonOre: 4, rareMetals: 1, polarVolatiles: 0 }, durationYears: 2 },
    { id: 'habitat_support', componentId: 'habitat', displayName: 'Test Habitat',
      description: 'Test habitat component.', mercuryCost: { commonOre: 2, rareMetals: 1, polarVolatiles: 1 }, durationYears: 1 },
    { id: 'power_controls', componentId: 'controls', displayName: 'Test Controls',
      description: 'Test controls component.', mercuryCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 }, durationYears: 1 },
  ] as const;
  const expansion = { mercuryCost: { commonOre: 7, rareMetals: 2, polarVolatiles: 1 }, durationYears: 4 };
  return { routeId: 'test-route', unlockConditionId: 'test-unlock', basePopulationCapacity: 100,
    expansionPopulationCapacity: 25, maximumExpansionModules: 3, expansionComponentId: 'module',
    expansionDisplayName: 'Test Module', expansionDescription: 'Test expansion component.',
    basePackages: packageFunding, expansion };
}

export function syntheticTerminatorCity(): TerminatorCityRecord {
  return { kind: 'terminator', id: 'test-city', name: 'Test City', planetId: 'venus', routeId: 'test-route',
    population: 100, commissionedYear: 20, expansionModules: 0,
    propulsion: createTerminatorPropulsionState(20, () => 0.5),
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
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