import { describe, expect, it } from 'vitest';
import { isSpecialProjectFunding, isTerminatorProjectDefinition } from './colonization-special-project.validation';
import { syntheticTerminatorDefinition } from '../systems/colonization/colonization-prepared-terminator-test-fixtures';

describe('explicit hypothetical Terminator approval contract', () => {
  it('accepts explicit zero costs structurally, never missing cost/duration defaults', () => {
    const funding = { mercuryCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, durationYears: 1 };
    expect(isSpecialProjectFunding(funding)).toBe(true);
    expect(isSpecialProjectFunding({ mercuryCost: funding.mercuryCost })).toBe(false);
    expect(isSpecialProjectFunding({ ...funding, durationYears: 0 })).toBe(false);
    expect(isSpecialProjectFunding({ ...funding, mercuryCost: { commonOre: 0, rareMetals: 0 } })).toBe(false);
    expect(isSpecialProjectFunding({ ...funding, paid: true })).toBe(false);
  });

  it('bounds total hypothetical maximum capacity with safe integers', () => {
    const definition = syntheticTerminatorDefinition();
    const edge = { ...definition, basePopulationCapacity: 1, expansionPopulationCapacity: 1,
      maximumExpansionModules: Number.MAX_SAFE_INTEGER - 1 };
    expect(isTerminatorProjectDefinition(edge)).toBe(true);
    expect(isTerminatorProjectDefinition({ ...edge, maximumExpansionModules: Number.MAX_SAFE_INTEGER })).toBe(false);
    expect(isTerminatorProjectDefinition({ ...edge, expansionPopulationCapacity: 2 })).toBe(false);
    expect(isTerminatorProjectDefinition({ ...definition, maximumExpansionModules: 0 })).toBe(true);
    for (const value of [0, -1, 0.5, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1]) {
      expect(isTerminatorProjectDefinition({ ...definition, basePopulationCapacity: value })).toBe(false);
      expect(isTerminatorProjectDefinition({ ...definition, expansionPopulationCapacity: value })).toBe(false);
    }
  });

  it('requires the three distinct whole-cost base packages with safe aggregate totals', () => {
    const definition = syntheticTerminatorDefinition();
    const { basePackages } = definition;
    expect(isTerminatorProjectDefinition(definition)).toBe(true);
    expect(isTerminatorProjectDefinition({ ...definition, basePackages: basePackages.slice(0, 2) })).toBe(false);
    expect(isTerminatorProjectDefinition({ ...definition, basePackages: basePackages.map((item, index) =>
      index === 1 ? { ...item, id: basePackages[0].id } : item) })).toBe(false);
    expect(isTerminatorProjectDefinition({ ...definition, basePackages: basePackages.map((item, index) =>
      index === 0 ? { ...item, durationYears: 1.5 } : item) })).toBe(false);
    expect(isTerminatorProjectDefinition({ ...definition, basePackages: basePackages.map(item => ({
      ...item, mercuryCost: { ...item.mercuryCost, commonOre: Number.MAX_SAFE_INTEGER },
    })) })).toBe(false);
    expect(isTerminatorProjectDefinition({ ...definition, expansion: {
      ...definition.expansion, durationYears: 1.5,
    } })).toBe(false);
  });

  it('rejects missing/extra/non-data approval fields', () => {
    for (const key of Object.keys(syntheticTerminatorDefinition())) {
      const definition: Record<string, unknown> = { ...syntheticTerminatorDefinition() };
      delete definition[key];
      expect(isTerminatorProjectDefinition(definition)).toBe(false);
    }
    expect(isTerminatorProjectDefinition(null)).toBe(false);
    expect(isTerminatorProjectDefinition({ ...syntheticTerminatorDefinition(), approved: true })).toBe(false);
    expect(isTerminatorProjectDefinition(Object.defineProperty(syntheticTerminatorDefinition(), 'routeId', {
      enumerable: true, get: () => { throw new Error('must not read'); },
    }))).toBe(false);
  });
});