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
const terminatorDefinition: TerminatorProjectDefinition = {
  routeId: 'twilight', unlockConditionId: 'approved-unlock', basePopulationCapacity: 300,
  expansionPopulationCapacity: 50, maximumExpansionModules: 3,
  commissioning: funding, expansion: funding,
};
const terminator = {
  kind: 'terminator', id: 'twilight-city', name: 'Twilight', planetId: 'venus', population: 350,
  routeId: 'twilight', commissionedYear: 20, expansionModules: 1,
};
const outpostDefinition = {
  siteId: 'drill-site', unlockConditionId: 'approved-outpost-unlock', population: 12,
  discoveryDelayYears: 40, commissioning: funding,
};
const outpost = {
  kind: 'outpost', id: 'drill', name: 'Drill', planetId: 'mars', population: 12,
  siteId: 'drill-site', establishedYear: 20, discoveryDueYear: 60, discoveryCompletedYear: null,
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
    expect(isResearchOutpostRecord({ ...outpost, discoveryDueYear: 61 }, outpostDefinition)).toBe(false);
    expect(isResearchOutpostRecord({ ...outpost, siteId: 'other' }, outpostDefinition)).toBe(false);
    expect(isResearchOutpostRecord({ ...outpost, discoveryCompletedYear: 60 })).toBe(true);
    expect(isResearchOutpostRecord({ ...outpost, discoveryCompletedYear: 59 })).toBe(false);
    expect(isResearchOutpostRecord({ ...outpost, discoveryDueYear: 20 })).toBe(false);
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