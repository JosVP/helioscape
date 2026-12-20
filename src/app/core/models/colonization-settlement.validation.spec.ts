import { describe, expect, it } from 'vitest';
import type { CloudSettlementRecord, OrdinarySettlementRecord } from './colonization-settlement.model';
import {
  isCloudSettlementRecord, isOrdinarySettlementRecord, isRegionalOrCloudSettlementRecord,
  isSecondaryFocusAllocation, isSettlementFocus, isSettlementTier,
} from './colonization-settlement.validation';

const ordinary: OrdinarySettlementRecord = {
  kind: 'ordinary', id: 'arcadia', name: 'Arcadia', planetId: 'mars', population: 120,
  progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
  regionId: 'arcadia-region', environment: 'surface', primaryFocus: 'agriculture',
  foundedYear: 20, secondaryFocus: null,
};
const cloud: CloudSettlementRecord = {
  kind: 'cloud', id: 'cloud-settlement', name: 'Cloud Settlement', planetId: 'venus', population: 120,
  progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
  siteId: 'sky-site', primaryFocus: 'city', foundedYear: 20,
};
const secondary = {
  focus: 'city', assignedPopulation: 20, activationPrimaryPopulation: 100, splitRemainder: 0,
};

describe('additive settlement contracts', () => {
  it('accepts explicit ordinary/cloud discriminants without changing active types', () => {
    expect(isRegionalOrCloudSettlementRecord(ordinary)).toBe(true);
    expect(isRegionalOrCloudSettlementRecord(cloud)).toBe(true);
    expect(isOrdinarySettlementRecord(cloud)).toBe(false);
    expect(isCloudSettlementRecord(ordinary)).toBe(false);
    for (const focus of ['agriculture', 'mining', 'city']) expect(isSettlementFocus(focus)).toBe(true);
    for (const tier of ['pioneer', 'established', 'developed', 'highly_developed']) {
      expect(isSettlementTier(tier)).toBe(true);
    }
    expect(isSettlementFocus('balanced')).toBe(false);
    expect(isSettlementTier('capital')).toBe(false);
  });

  it.each([null, undefined, [], 4, 'ordinary', {}])('rejects malformed root %s', value => {
    expect(isRegionalOrCloudSettlementRecord(value)).toBe(false);
    expect(isSecondaryFocusAllocation(value)).toBe(false);
  });

  it.each(['regionId', 'primaryFocus', 'secondaryFocus', 'kind'])('requires %s', key => {
    const missing: Record<string, unknown> = { ...ordinary };
    delete missing[key];
    expect(isOrdinarySettlementRecord(missing)).toBe(false);
  });

  it.each([-1, NaN, Infinity, -Infinity, 1.5, Number.MAX_SAFE_INTEGER + 1])(
    'rejects invalid resident counts %s', population => {
      expect(isOrdinarySettlementRecord({ ...ordinary, population })).toBe(false);
      expect(isCloudSettlementRecord({ ...cloud, population })).toBe(false);
    },
  );

  it('requires concrete locations, finite years and permitted environments/focuses', () => {
    expect(isOrdinarySettlementRecord({ ...ordinary, regionId: null })).toBe(false);
    expect(isOrdinarySettlementRecord({ ...ordinary, regionId: ' ' })).toBe(false);
    expect(isOrdinarySettlementRecord({ ...ordinary, environment: 'marine' })).toBe(false);
    expect(isOrdinarySettlementRecord({ ...ordinary, environment: 'underwater' })).toBe(false);
    expect(isOrdinarySettlementRecord({ ...ordinary, planetId: 'venus', environment: 'underwater' })).toBe(true);
    expect(isOrdinarySettlementRecord({ ...ordinary, planetId: 'venus', environment: 'underwater',
      primaryFocus: 'mining' })).toBe(false);
    expect(isCloudSettlementRecord({ ...cloud, siteId: null })).toBe(false);
    expect(isCloudSettlementRecord({ ...cloud, primaryFocus: 'mining' })).toBe(false);
    expect(isCloudSettlementRecord({ ...cloud, planetId: 'mars' })).toBe(false);
    expect(isOrdinarySettlementRecord({ ...ordinary, foundedYear: Infinity })).toBe(false);
    expect(isCloudSettlementRecord({ ...cloud, foundedYear: -1 })).toBe(false);
  });

  it('validates allocation facts, never stores primary population', () => {
    for (const splitRemainder of [0, 1, 2]) {
      expect(isOrdinarySettlementRecord({ ...ordinary, population: 150 + splitRemainder,
        secondaryFocus: { ...secondary, assignedPopulation: 50, splitRemainder } })).toBe(true);
    }
    expect(isOrdinarySettlementRecord({ ...ordinary, secondaryFocus: { ...secondary, assignedPopulation: 121 } })).toBe(false);
    expect(isOrdinarySettlementRecord({ ...ordinary, secondaryFocus: { ...secondary, focus: 'agriculture' } })).toBe(false);
    expect(isOrdinarySettlementRecord({ ...ordinary, secondaryFocus: { ...secondary, activationPrimaryPopulation: 101 } })).toBe(false);
    expect(isSecondaryFocusAllocation({ ...secondary, primaryPopulation: 100 })).toBe(false);
    for (const splitRemainder of [-1, 3, 0.5, NaN, Infinity, '1']) {
      expect(isSecondaryFocusAllocation({ ...secondary, splitRemainder })).toBe(false);
    }
    for (const invalid of [-1, NaN, Infinity, 0.5]) {
      expect(isSecondaryFocusAllocation({ ...secondary, assignedPopulation: invalid })).toBe(false);
      expect(isSecondaryFocusAllocation({ ...secondary, activationPrimaryPopulation: invalid })).toBe(false);
    }
  });

  it('rejects redistribution before fill and non-third shares afterwards', () => {
    expect(isOrdinarySettlementRecord({ ...ordinary, population: 121, secondaryFocus: secondary })).toBe(false);
    expect(isOrdinarySettlementRecord({ ...ordinary, secondaryFocus: { ...secondary, splitRemainder: 1 } })).toBe(false);
    expect(isOrdinarySettlementRecord({ ...ordinary, population: 180,
      secondaryFocus: { ...secondary, assignedPopulation: 80 } })).toBe(false);
    expect(isOrdinarySettlementRecord({ ...ordinary, population: 180,
      secondaryFocus: { ...secondary, assignedPopulation: 60 } })).toBe(true);
    expect(isOrdinarySettlementRecord({ ...ordinary, population: 180,
      secondaryFocus: { ...secondary, assignedPopulation: 60, splitRemainder: 2 } })).toBe(false);
  });

  it.each([
    [101, 101, 0, 0], [101, 151, 50, 0], [101, 152, 51, 0],
    [101, 153, 51, 1], [101, 154, 51, 2], [101, 155, 52, 0],
    [0, 0, 0, 0], [0, 1, 0, 1], [0, 2, 0, 2], [0, 3, 1, 0],
  ])('accepts reachable allocation P=%s total=%s S=%s carry=%s',
    (activationPrimaryPopulation, population, assignedPopulation, splitRemainder) => {
      expect(isOrdinarySettlementRecord({ ...ordinary, population,
        secondaryFocus: { ...secondary, activationPrimaryPopulation, assignedPopulation, splitRemainder } })).toBe(true);
    });

  it('keeps ordinary development fields out of cloud records under D10', () => {
    for (const key of ['regionId', 'tier', 'developmentStage', 'secondaryFocus', 'primaryPopulation']) {
      expect(isCloudSettlementRecord({ ...cloud, [key]: null })).toBe(false);
    }
    expect(isOrdinarySettlementRecord({ ...ordinary, tier: 'developed' })).toBe(false);
  });

  it('does not mutate frozen records or nested allocations', () => {
    const input = Object.freeze({ ...ordinary, secondaryFocus: Object.freeze(secondary) });
    const before = structuredClone(input);
    expect(isOrdinarySettlementRecord(input)).toBe(true);
    expect(input).toEqual(before);
    expect(isCloudSettlementRecord(Object.freeze(cloud))).toBe(true);
  });
});