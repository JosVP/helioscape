import { describe, expect, it } from 'vitest';
import { syntheticTerminatorDefinition } from '../../systems/colonization/colonization-prepared-terminator-test-fixtures';
import { getTerminatorMercuryComponent } from './terminator-mercury-component';

describe('prepared Terminator Mercury components', () => {
  it('maps the configured package and expansion costs and durations to project-only components', () => {
    const definition = syntheticTerminatorDefinition();
    const project = { purpose: 'poc' as const, notice: 'Synthetic test data.', routeRegionIds: ['test-region'],
      definition };
    const basePackage = getTerminatorMercuryComponent('route', project);
    const expansion = getTerminatorMercuryComponent('module', project);

    expect(basePackage).toEqual({
      id: 'route',
      displayName: 'Test Route',
      description: 'Test route component.',
      buildTimeYears: 2,
      cost: { commonOre: 4, rareMetals: 1, polarVolatiles: 0 },
      unlockCondition: 'test-unlock',
      maxInstances: null,
      targetEffect: 'terminator_component',
      projectOnly: 'terminator',
    });
    expect(expansion).toEqual(expect.objectContaining({
      id: 'module',
      displayName: 'Test Module',
      buildTimeYears: 4,
      cost: { commonOre: 7, rareMetals: 2, polarVolatiles: 1 },
      projectOnly: 'terminator',
    }));
    expect(getTerminatorMercuryComponent('unknown', project)).toBeUndefined();
    expect(getTerminatorMercuryComponent('route', undefined)).toBeUndefined();
  });
});
