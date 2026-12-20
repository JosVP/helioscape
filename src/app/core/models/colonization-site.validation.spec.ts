import { describe, expect, it } from 'vitest';
import type { TerminatorProjectDefinition } from './colonization-special-project.model';
import {
  isCloudSiteDefinition, isResearchOutpostRecord, isResearchOutpostSiteDefinition,
  isTerminatorCityRecord,
} from './colonization-site.validation';
import {
  isResearchOutpostProjectDefinition, isSpecialProjectFunding, isTerminatorProjectDefinition,
} from './colonization-special-project.validation';

// Arbitrary fixtures only. No approval, module cap or special-project defaults are authored here.
const funding = { mercuryCost: { commonOre: 7, rareMetals: 2, polarVolatiles: 1 }, durationYears: 4 };
const basePackages = [
  { id: 'route_propulsion', componentId: 'route', displayName: 'Test Route', description: 'Test route component.',
    mercuryCost: { commonOre: 4, rareMetals: 1, polarVolatiles: 0 }, durationYears: 2 },
  { id: 'habitat_support', componentId: 'habitat', displayName: 'Test Habitat', description: 'Test habitat component.',
    mercuryCost: { commonOre: 2, rareMetals: 1, polarVolatiles: 1 }, durationYears: 1 },
  { id: 'power_controls', componentId: 'controls', displayName: 'Test Controls', description: 'Test controls component.',
    mercuryCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 }, durationYears: 1 },
] as const;
const terminatorDefinition: TerminatorProjectDefinition = {
  routeId: 'twilight', unlockConditionId: 'approved-unlock', basePopulationCapacity: 300,
  expansionPopulationCapacity: 50, maximumExpansionModules: 3,
  expansionComponentId: 'module', expansionDisplayName: 'Test Module',
  expansionDescription: 'Test expansion component.', basePackages, expansion: funding,
};
const terminator = {
  kind: 'terminator', id: 'twilight-city', name: 'Twilight', planetId: 'venus', population: 350,
  progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
  routeId: 'twilight', commissionedYear: 20, expansionModules: 1,
  propulsion: { unitCount: 3, failedUnit: null, failureCount: 0, firstFailureYear: null,
    nextFailureYear: 170, robustResearchAvailableYear: null, robustResearchCompletedYear: null,
    upgraded: false, orders: [] },
};
const outpostDefinition = {
  siteId: 'drill-site', unlockConditionId: 'approved-outpost-unlock', population: 12,
  discoveryDelayYears: 40, findingVariationYears: 0, commissioning: funding,
};
const outpost = {
  kind: 'outpost', id: 'drill', name: 'Drill', planetId: 'mars', population: 12,
  progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
  siteId: 'drill-site', establishedYear: 20, findings: [
    { id: 'initial-finding', cultureEventId: 'initial-event', dueYear: 60, completedYear: null },
    { id: 'later-finding', cultureEventId: 'later-event', dueYear: 90, completedYear: null },
  ],
};
const cloudSite = {
  kind: 'cloud_site', id: 'cloud-site', planetId: 'venus',
  characteristics: { fertility: 3, habitability: 3, minerals: 0 }, allowedFocuses: ['agriculture', 'city'],
};

describe('authored cloud sites and separate special records', () => {
  it('requires authored cloud identity, fixed traits and both allowed non-mining roles', () => {
    expect(isCloudSiteDefinition(cloudSite)).toBe(true);
    expect(isCloudSiteDefinition({ ...cloudSite, id: '' })).toBe(false);
    expect(isCloudSiteDefinition({ ...cloudSite, regionId: 'region' })).toBe(false);
    for (const characteristics of [
      { fertility: 2, habitability: 3, minerals: 0 },
      { fertility: 3, habitability: 2, minerals: 0 },
      { fertility: 3, habitability: 3, minerals: 1 },
    ]) expect(isCloudSiteDefinition({ ...cloudSite, characteristics })).toBe(false);
    for (const allowedFocuses of [[], ['agriculture'], ['agriculture', 'mining'], ['city', 'city']]) {
      expect(isCloudSiteDefinition({ ...cloudSite, allowedFocuses })).toBe(false);
    }
  });

  it('keeps Terminator commissioned, planet-owned and strictly tierless', () => {
    expect(isTerminatorCityRecord(terminator)).toBe(true);
    expect(isTerminatorCityRecord(terminator, terminatorDefinition)).toBe(true);
    expect(isTerminatorCityRecord({ ...terminator, kind: 'cloud' })).toBe(false);
    expect(isTerminatorCityRecord({ ...terminator, planetId: 'mars' })).toBe(false);
    expect(isTerminatorCityRecord({ ...terminator, routeId: null })).toBe(false);
    expect(isTerminatorCityRecord({ ...terminator, commissionedYear: Infinity })).toBe(false);
    for (const key of ['regionId', 'siteId', 'tier', 'developmentStage', 'primaryFocus', 'secondaryFocus', 'capacity']) {
      expect(isTerminatorCityRecord({ ...terminator, [key]: null })).toBe(false);
      expect(isResearchOutpostRecord({ ...outpost, [key === 'siteId' ? 'regionId' : key]: null })).toBe(false);
    }
  });

  it('requires exact propulsion state and resource-conserving repair debt', () => {
    expect(isTerminatorCityRecord({ ...terminator,
      propulsion: { ...terminator.propulsion, failedUnit: 3 } })).toBe(false);
    expect(isTerminatorCityRecord({ ...terminator,
      propulsion: { ...terminator.propulsion, unknown: true } })).toBe(false);
    expect(isTerminatorCityRecord({ ...terminator, propulsion: undefined })).toBe(false);
    const repair = { id: 'repair-1', kind: 'repair', stage: 'funding', orderedYear: 40,
      completedYear: null, cost: { commonOre: 100, rareMetals: 40, polarVolatiles: 10 },
      paid: { commonOre: 20, rareMetals: 0, polarVolatiles: 10 },
      debt: { commonOre: 80, rareMetals: 40, polarVolatiles: 0 } };
    expect(isTerminatorCityRecord({ ...terminator, propulsion: {
      ...terminator.propulsion, failedUnit: 0, failureCount: 1, firstFailureYear: 40,
      nextFailureYear: null, robustResearchAvailableYear: 40, orders: [repair],
    } })).toBe(true);
    expect(isTerminatorCityRecord({ ...terminator, propulsion: {
      ...terminator.propulsion, failedUnit: 0, failureCount: 1, firstFailureYear: 40,
      nextFailureYear: null, robustResearchAvailableYear: 40,
      orders: [{ ...repair, debt: { ...repair.debt, rareMetals: 39 } }],
    } })).toBe(false);
  });

  it('checks finite integer module counts and only uses supplied authored limits', () => {
    for (const expansionModules of [-1, NaN, Infinity, 0.5, Number.MAX_SAFE_INTEGER + 1]) {
      expect(isTerminatorCityRecord({ ...terminator, expansionModules })).toBe(false);
    }
    expect(isTerminatorCityRecord({ ...terminator, expansionModules: 4 })).toBe(true);
    expect(isTerminatorCityRecord({ ...terminator, expansionModules: 4 }, terminatorDefinition)).toBe(false);
    expect(isTerminatorCityRecord({ ...terminator, population: 351 }, terminatorDefinition)).toBe(false);
    expect(isTerminatorCityRecord({ ...terminator, routeId: 'other' }, terminatorDefinition)).toBe(false);
    expect(isTerminatorCityRecord(terminator, {})).toBe(false);
    expect(isTerminatorCityRecord(terminator, null)).toBe(false);
  });

  it('keeps outpost discovery facts and approved fixed population separate from ordinary settlements', () => {
    expect(isResearchOutpostSiteDefinition({ kind: 'outpost_site', id: 'drill-site', planetId: 'mars',
      regionId: 'jezero', discoveryEventId: 'discovery' })).toBe(true);
    expect(isResearchOutpostRecord(outpost)).toBe(true);
    expect(isResearchOutpostRecord(outpost, outpostDefinition)).toBe(true);
    expect(isResearchOutpostRecord({ ...outpost, population: 13 }, outpostDefinition)).toBe(false);
    expect(isResearchOutpostRecord({ ...outpost,
      findings: [{ ...outpost.findings[0], dueYear: 61 }, outpost.findings[1]] }, outpostDefinition)).toBe(false);
    expect(isResearchOutpostRecord({ ...outpost, siteId: 'other' }, outpostDefinition)).toBe(false);
    expect(isResearchOutpostRecord({ ...outpost, findings: [
      { ...outpost.findings[0], completedYear: 60 }, outpost.findings[1],
    ] }, outpostDefinition)).toBe(true);
    expect(isResearchOutpostRecord({ ...outpost, findings: [
      { ...outpost.findings[0], completedYear: 59 }, outpost.findings[1],
    ] })).toBe(false);
    expect(isResearchOutpostRecord({ ...outpost, findings: [
      { ...outpost.findings[0], dueYear: 20 }, outpost.findings[1],
    ] })).toBe(false);
    expect(isResearchOutpostRecord({ ...outpost, findings: [
      outpost.findings[0], { ...outpost.findings[1], dueYear: 60 },
    ] })).toBe(false);
    expect(isResearchOutpostRecord({ ...outpost, population: -1 })).toBe(false);
    expect(isResearchOutpostRecord({ ...outpost, primaryFocus: 'city' })).toBe(false);
  });

  it('requires present special configs to provide all explicit cost, duration and capacity fields', () => {
    expect(isTerminatorProjectDefinition(terminatorDefinition)).toBe(true);
    expect(isResearchOutpostProjectDefinition(outpostDefinition)).toBe(true);
    expect(isSpecialProjectFunding({ mercuryCost: funding.mercuryCost })).toBe(false);
    expect(isSpecialProjectFunding({ ...funding, mercuryCost: { food: 1, minerals: 1, components: 1 } })).toBe(false);
    for (const invalid of [-1, NaN, Infinity]) {
      expect(isSpecialProjectFunding({ ...funding, durationYears: invalid })).toBe(false);
      expect(isSpecialProjectFunding({ ...funding, mercuryCost: { ...funding.mercuryCost, commonOre: invalid } })).toBe(false);
      expect(isTerminatorProjectDefinition({ ...terminatorDefinition, maximumExpansionModules: invalid })).toBe(false);
      expect(isResearchOutpostProjectDefinition({ ...outpostDefinition, discoveryDelayYears: invalid })).toBe(false);
    }
    expect(isTerminatorProjectDefinition({ ...terminatorDefinition, maximumExpansionModules: 0.5 })).toBe(false);
    expect(isTerminatorProjectDefinition({ ...terminatorDefinition, basePopulationCapacity: 0 })).toBe(false);
    expect(isTerminatorProjectDefinition({ ...terminatorDefinition, basePopulationCapacity: Number.MAX_SAFE_INTEGER })).toBe(false);
    expect(isResearchOutpostProjectDefinition({ ...outpostDefinition, population: 0 })).toBe(false);
  });

  it('rejects malformed roots and leaves frozen special facts unchanged', () => {
    for (const input of [null, undefined, [], {}, 'terminator']) {
      expect(isTerminatorCityRecord(input)).toBe(false);
      expect(isResearchOutpostRecord(input)).toBe(false);
      expect(isCloudSiteDefinition(input)).toBe(false);
    }
    const inputs = [Object.freeze(terminator), Object.freeze(outpost), Object.freeze(cloudSite)];
    const before = structuredClone(inputs);
    expect(isTerminatorCityRecord(inputs[0], Object.freeze(terminatorDefinition))).toBe(true);
    expect(isResearchOutpostRecord(inputs[1], Object.freeze(outpostDefinition))).toBe(true);
    expect(isCloudSiteDefinition(inputs[2])).toBe(true);
    expect(inputs).toEqual(before);
  });
});