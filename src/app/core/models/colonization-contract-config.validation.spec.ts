import { describe, expect, it } from 'vitest';
import type { ColonizationContractConfig } from './colonization-contract-config.model';
import { isCivilizationProfiles, isColonizationContractConfig } from './colonization-contract-config.validation';

// Synthetic values test independent configuration only, not approved gameplay balance.
const conditions = [{ kind: 'colonization_unlocked' }] as const;
const profiles = {
  mars: { id: 'mars', planetId: 'mars', populationTarget: 123, conditions },
  venus_spun: { id: 'venus_spun', planetId: 'venus', populationTarget: 456, conditions },
  venus_unspun: { id: 'venus_unspun', planetId: 'venus', populationTarget: 789, conditions },
} as const;
const funding = { mercuryCost: { commonOre: 2, rareMetals: 1, polarVolatiles: 0 }, durationYears: 3 };
const basePackages = [
  { id: 'route_propulsion', componentId: 'route', displayName: 'Test Route', description: 'Test route component.',
    mercuryCost: { commonOre: 4, rareMetals: 1, polarVolatiles: 0 }, durationYears: 2 },
  { id: 'habitat_support', componentId: 'habitat', displayName: 'Test Habitat', description: 'Test habitat component.',
    mercuryCost: { commonOre: 2, rareMetals: 1, polarVolatiles: 1 }, durationYears: 1 },
  { id: 'power_controls', componentId: 'controls', displayName: 'Test Controls', description: 'Test controls component.',
    mercuryCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 }, durationYears: 1 },
] as const;
const terminator = {
  purpose: 'poc',
  notice: 'Provisional test route.',
  routeRegionIds: ['venus_aphrodite_basin'],
  definition: { routeId: 'route', unlockConditionId: 'unlock', basePopulationCapacity: 100,
    expansionPopulationCapacity: 20, maximumExpansionModules: 3, expansionComponentId: 'module',
    expansionDisplayName: 'Test Module', expansionDescription: 'Test expansion component.',
    basePackages, expansion: funding },
} as const;
const config = {
  economy: {
    consumptionPerResidentYear: { food: 1, minerals: 2, components: 3 },
    productionPerResidentYear: { food: 4, minerals: 5, components: 6 },
    starModifiers: { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5 },
    tierModifiers: { pioneer: 1, established: 2, developed: 3, highly_developed: 4 },
    researchImprovements: { denseLivingGrowthMultiplier: 1.05,
      molecularFabricationOutputMultiplier: 1.05, foodSynthesisOutputMultiplier: 1.05 },
    reserveCapacityConsumptionRatio: 2,
  },
  population: { softCapacityPerHabitabilityStar: 100, zeroHabitabilitySealedCapacity: 250_000,
    regionSize: { relationship: 'square-root', minimumMultiplier: 0.7, maximumMultiplier: 1.5 },
    tierThresholds: { established: 0.1, developed: 0.3, highly_developed: 0.8 } },
  profiles,
  terminator,
  outposts: [{ siteId: 'site', unlockConditionId: 'outpost-unlock', population: 12,
    discoveryDelayYears: 30, findingVariationYears: 5, commissioning: funding }],
} satisfies ColonizationContractConfig;

describe('optional approval-dependent contract configuration', () => {
  it('accepts absent approval data without synthesizing defaults or mutating input', () => {
    const input = Object.freeze({});
    expect(isColonizationContractConfig(input)).toBe(true);
    expect(Object.keys(input)).toEqual([]);
    expect(isColonizationContractConfig({ outposts: [] })).toBe(true);
    expect(isColonizationContractConfig(config)).toBe(true);
    const frozen = Object.freeze(structuredClone(config));
    const before = structuredClone(frozen);
    expect(isColonizationContractConfig(frozen)).toBe(true);
    expect(frozen).toEqual(before);
  });

  it.each(['economy', 'population', 'profiles', 'terminator', 'outposts'])(
    'rejects malformed present %s rather than treating it as absent', key => {
      for (const value of [undefined, null, false, 0, 'unapproved', {}]) {
        expect(isColonizationContractConfig({ [key]: value })).toBe(false);
      }
    },
  );

  it('requires regionSize whenever optional population tuning is supplied', () => {
    const { regionSize: _size, ...missing } = config.population;
    expect(isColonizationContractConfig({ population: missing })).toBe(false);
    for (const regionSize of [undefined, null, {},
      { relationship: 'linear', minimumMultiplier: 0.7, maximumMultiplier: 1.5 },
      { relationship: 'square-root', minimumMultiplier: 1.5, maximumMultiplier: 0.7 },
    ]) expect(isColonizationContractConfig({ population: { ...config.population, regionSize } })).toBe(false);
  });

  it('requires all three independently authored profile targets with matching IDs', () => {
    expect(isCivilizationProfiles(profiles)).toBe(true);
    expect(isCivilizationProfiles({ mars: profiles.mars })).toBe(false);
    expect(isCivilizationProfiles({ ...profiles, venus_spun: { ...profiles.venus_spun, id: 'venus_unspun' } })).toBe(false);
    expect(isCivilizationProfiles({ ...profiles, mars: { ...profiles.mars, populationTarget: undefined } })).toBe(false);
    expect(isCivilizationProfiles({ ...profiles, venus_unspun: { ...profiles.venus_unspun, populationTarget: NaN } })).toBe(false);
  });

  it('rejects incomplete gates, duplicate outpost sites and sparse definitions', () => {
    expect(isColonizationContractConfig({ terminator: { routeId: 'route' } })).toBe(false);
    const outpost = config.outposts?.[0];
    expect(isColonizationContractConfig({ outposts: [outpost, outpost] })).toBe(false);
    expect(isColonizationContractConfig({ outposts: new Array(2) })).toBe(false);
    expect(isColonizationContractConfig({ outposts: [{ siteId: 'site' }] })).toBe(false);
    expect(isColonizationContractConfig({ ...config, importResource: 'ore' })).toBe(false);
  });

  it('rejects malformed roots, unsupported own keys and legacy/version aliases', () => {
    for (const value of [null, undefined, [], 1, 'config', new Date()]) {
      expect(isColonizationContractConfig(value)).toBe(false);
    }
    expect(isColonizationContractConfig({ version: 6 })).toBe(false);
    expect(isColonizationContractConfig({ regionalEconomy: {} })).toBe(false);
    expect(isColonizationContractConfig({ [Symbol('hidden')]: true })).toBe(false);
  });
});