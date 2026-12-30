import { describe, expect, it } from 'vitest';
import type { PlanetEconomySnapshot } from './colonization-economy.model';
import type { ColonyEconomyTuning } from './colonization-economy-tuning.model';
import {
  isColonyEconomyTuning, isColonyPopulationTuning, isColonyResourceAmounts,
  isColonyResourceCoverage, isPlanetEconomySnapshot,
} from './colonization-economy.validation';

// Arbitrary contract fixtures, not approved gameplay tuning or runtime defaults.
const amounts = { food: 4, minerals: 10, components: 1 };
const tuning: ColonyEconomyTuning = {
  consumptionPerResidentYear: amounts, productionPerResidentYear: amounts,
  starModifiers: { 1: 0.2, 2: 0.4, 3: 1, 4: 1.1, 5: 1.4 },
  tierModifiers: { pioneer: 0.5, established: 0.7, developed: 1, highly_developed: 1.1 },
  researchImprovements: { denseLivingGrowthMultiplier: 1.05,
    molecularFabricationOutputMultiplier: 1.05, foodSynthesisOutputMultiplier: 1.05 },
  reserveCapacityConsumptionRatio: 1.7,
};
const population = {
  softCapacityPerHabitabilityStar: 100,
  zeroHabitabilitySealedCapacity: 250_000,
  regionSize: { relationship: 'square-root', minimumMultiplier: 0.7, maximumMultiplier: 1.5 },
  tierThresholds: { established: 0.1, developed: 0.3, highly_developed: 0.8 },
};
const snapshot: PlanetEconomySnapshot = {
  planetId: 'mars', year: 20, annualProduction: { food: 8, minerals: 5, components: 0 },
  annualConsumption: amounts, annualSurplus: { food: 4, minerals: -5, components: -1 },
  productionCoverage: { food: 2, minerals: 0.5, components: 0 }, reserveCapacity: amounts,
};

describe('colony economy read contracts', () => {
  it('accepts colony tonnes, including fractional amounts, but not Mercury streams', () => {
    expect(isColonyResourceAmounts({ ...amounts, food: 0.25 })).toBe(true);
    expect(isColonyResourceAmounts({ commonOre: 1, rareMetals: 1, polarVolatiles: 1 })).toBe(false);
    expect(isColonyResourceAmounts({ ...amounts, commonOre: 1 })).toBe(false);
    expect(isColonyResourceAmounts({ food: 1, minerals: 2 })).toBe(false);
  });

  it.each([-1, NaN, Infinity, -Infinity, '1', null, undefined])('rejects invalid quantity %s', value => {
    for (const resource of ['food', 'minerals', 'components']) {
      expect(isColonyResourceAmounts({ ...amounts, [resource]: value })).toBe(false);
    }
  });

  it('accepts signed surplus and uncapped coverage, without stock or eligibility fields', () => {
    expect(isPlanetEconomySnapshot(snapshot)).toBe(true);
    expect(isColonyResourceCoverage({ food: null, minerals: 200, components: 0 })).toBe(true);
    expect(isPlanetEconomySnapshot({ ...snapshot, reserveStock: amounts })).toBe(false);
    expect(isPlanetEconomySnapshot({ ...snapshot, selfSufficient: true })).toBe(false);
    expect(isPlanetEconomySnapshot({ ...snapshot, annualSurplus: { ...amounts, food: NaN } })).toBe(false);
    expect(isPlanetEconomySnapshot({ ...snapshot, annualProduction: { ...amounts, food: -1 } })).toBe(false);
    expect(isPlanetEconomySnapshot({ ...snapshot, reserveCapacity: { ...amounts, food: Infinity } })).toBe(false);
    expect(isColonyResourceCoverage({ ...amounts, food: -1 })).toBe(false);
    expect(isColonyResourceCoverage({ ...amounts, food: Infinity })).toBe(false);
  });

  it('requires independently authored positive-star and tier modifier tables', () => {
    expect(isColonyEconomyTuning(tuning)).toBe(true);
    expect(isColonyEconomyTuning({ ...tuning, starModifiers: { 1: 1, 2: 1, 3: 1, 4: 1 } })).toBe(false);
    expect(isColonyEconomyTuning({ ...tuning, starModifiers: { ...tuning.starModifiers, 0: 1 } })).toBe(false);
    expect(isColonyEconomyTuning({ ...tuning, tierModifiers: { developed: 1 } })).toBe(false);
    expect(isColonyEconomyTuning({ ...tuning, starModifiers: { ...tuning.starModifiers, 1: NaN } })).toBe(false);
    expect(isColonyEconomyTuning({ ...tuning, tierModifiers: { ...tuning.tierModifiers, pioneer: -1 } })).toBe(false);
    expect(isColonyEconomyTuning({ ...tuning, reserveCapacityConsumptionRatio: 0 })).toBe(false);
  });

  it('requires positive soft capacity and ordered fractional tier thresholds, not populations', () => {
    expect(isColonyPopulationTuning(population)).toBe(true);
    for (const capacity of [0, -1, NaN, Infinity]) {
      expect(isColonyPopulationTuning({ ...population, softCapacityPerHabitabilityStar: capacity })).toBe(false);
    }
    for (const capacity of [0, -1, 1.5, NaN, Infinity]) {
      expect(isColonyPopulationTuning({ ...population, zeroHabitabilitySealedCapacity: capacity })).toBe(false);
    }
    for (const thresholds of [
      { established: 0, developed: 0.3, highly_developed: 0.8 },
      { established: 0.3, developed: 0.3, highly_developed: 0.8 },
      { established: 0.5, developed: 0.3, highly_developed: 0.8 },
      { established: 0.1, developed: 0.3, highly_developed: 1.1 },
      { established: 0.1, developed: Infinity, highly_developed: 0.8 },
    ]) expect(isColonyPopulationTuning({ ...population, tierThresholds: thresholds })).toBe(false);
  });

  it('requires finite research multipliers without inventing missing tuning', () => {
    expect(isColonyEconomyTuning({ ...tuning, researchImprovements: undefined })).toBe(false);
    for (const key of Object.keys(tuning.researchImprovements)) {
      for (const value of [0.99, NaN, Infinity, null, undefined]) {
        expect(isColonyEconomyTuning({ ...tuning,
          researchImprovements: { ...tuning.researchImprovements, [key]: value } })).toBe(false);
      }
    }
  });

  it('requires strict region size tuning without reference areas or defaults', () => {
    const { regionSize: _size, ...missing } = population;
    expect(isColonyPopulationTuning(missing)).toBe(false);
    for (const regionSize of [undefined, null, {},
      { ...population.regionSize, relationship: 'linear' },
      { ...population.regionSize, minimumMultiplier: 0 },
      { ...population.regionSize, maximumMultiplier: Infinity },
      { ...population.regionSize, minimumMultiplier: 2 },
      { ...population.regionSize, referenceAreas: { mars: 1 } },
    ]) expect(isColonyPopulationTuning({ ...population, regionSize })).toBe(false);
  });

  it('rejects malformed roots and never mutates inputs', () => {
    for (const value of [null, [], {}, undefined, 1]) {
      expect(isPlanetEconomySnapshot(value)).toBe(false);
      expect(isColonyEconomyTuning(value)).toBe(false);
      expect(isColonyPopulationTuning(value)).toBe(false);
    }
    const frozen = Object.freeze({ ...snapshot, annualProduction: Object.freeze(snapshot.annualProduction) });
    const before = structuredClone(frozen);
    expect(isPlanetEconomySnapshot(frozen)).toBe(true);
    expect(frozen).toEqual(before);
  });
});