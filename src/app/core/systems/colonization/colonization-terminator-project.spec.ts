import { describe, expect, it } from 'vitest';
import terminatorProjectJson from '../../../../../public/data/ai/colonization/terminator-project.json';
import type {
  ColonizationPlanetDefinition, ColonizationState, TerminatorConstructionProject,
} from '@app/core/models';
import { createInitialColonization } from '../../services/game-state/colonization-state.reducer';
import { isTerminatorConstructionProject } from '../../models/colonization-terminator-construction.validation';
import { marsColonization, venusColonization } from '../../testing/colonization-test-data';
import {
  syntheticTerminatorCity, syntheticTerminatorDefinition,
} from './colonization-prepared-terminator-test-fixtures';
import {
  completeTerminatorConstructionComponent, getTerminatorBaseProjectRequirement,
} from './colonization-terminator-project';

describe('Terminator base-project requirement', () => {
  it('aggregates the complete package cost and work without changing the definition', () => {
    const definition = syntheticTerminatorDefinition();
    const before = structuredClone(definition);
    expect(getTerminatorBaseProjectRequirement(definition)).toEqual({
      mercuryCost: { commonOre: 7, rareMetals: 2, polarVolatiles: 1 },
      fabricationYears: 4,
    });
    expect(definition).toEqual(before);
  });

  it('fails closed for an incomplete or invalid package set', () => {
    const definition = syntheticTerminatorDefinition();
    expect(getTerminatorBaseProjectRequirement({
      ...definition, basePackages: definition.basePackages.slice(0, 2),
    })).toBeNull();
    expect(getTerminatorBaseProjectRequirement(null)).toBeNull();
  });

  it('uses the approved provisional whole-project price, workload and capacities', () => {
    const project = terminatorProjectJson.definition;
    expect(getTerminatorBaseProjectRequirement(project)).toEqual({
      mercuryCost: { commonOre: 800, rareMetals: 300, polarVolatiles: 100 },
      fabricationYears: 24,
    });
    expect(project).toMatchObject({
      basePopulationCapacity: 600_000, expansionPopulationCapacity: 150_000,
      maximumExpansionModules: 2,
      expansion: { mercuryCost: { commonOre: 150, rareMetals: 60, polarVolatiles: 20 },
        durationYears: 6 },
    });
  });

  it('validates exact project component ownership and commissions only after every delivery', () => {
    const definition = syntheticTerminatorDefinition();
    const requiredComponentIds = definition.basePackages.map(item => item.componentId);
    const project: TerminatorConstructionProject = {
      kind: 'terminator_commission', id: 'build-city', cityId: 'twilight-city', name: 'Twilight City',
      routeId: definition.routeId, startedYear: 10, requiredComponentIds,
      completedComponentIds: [], completedYear: null,
    };
    expect(isTerminatorConstructionProject(project, definition)).toBe(true);
    expect(isTerminatorConstructionProject({ ...project, completedComponentIds: ['unknown'] }, definition)).toBe(false);
    const initial = createInitialColonization(
      [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[], 10);
    let state: ColonizationState = {
      ...initial, venus: { ...initial.venus, terminatorProjects: { [project.id]: project } },
    };

    for (const componentId of requiredComponentIds.slice(0, -1)) {
      const result = completeTerminatorConstructionComponent(state, project.id, componentId, 20, definition);
      expect(result.accepted).toBe(true);
      expect(result.cityCreated).toBe(false);
      expect(result.state.venus.terminatorCities['twilight-city']).toBeUndefined();
      state = result.state;
    }
    const final = completeTerminatorConstructionComponent(state, project.id,
      requiredComponentIds[requiredComponentIds.length - 1] ?? '', 20, definition);
    expect(final).toMatchObject({ accepted: true, cityCreated: true });
    expect(final.state.venus.terminatorCities['twilight-city']).toMatchObject({
      population: 0, commissionedYear: 20, expansionModules: 0, routeId: definition.routeId,
    });
    expect(final.state.venus.terminatorProjects[project.id]?.completedYear).toBe(20);
    expect(completeTerminatorConstructionComponent(final.state, project.id,
      requiredComponentIds[0] ?? '', 21, definition).accepted).toBe(false);
  });

  it('adds capacity modules only after their project component arrives', () => {
    const definition = syntheticTerminatorDefinition();
    const base = syntheticTerminatorCity();
    const expansion: TerminatorConstructionProject = {
      kind: 'terminator_expansion', id: 'module-project', cityId: base.id, name: base.name,
      routeId: base.routeId, startedYear: 20, requiredComponentIds: [definition.expansionComponentId],
      completedComponentIds: [], completedYear: null,
    };
    const initial = createInitialColonization(
      [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[], 20);
    const state = { ...initial, venus: { ...initial.venus, terminatorCities: { [base.id]: base },
      terminatorProjects: { [expansion.id]: expansion } } };
    const result = completeTerminatorConstructionComponent(state, expansion.id,
      definition.expansionComponentId, 25, definition);
    expect(result.accepted).toBe(true);
    expect(result.cityCreated).toBe(false);
    expect(result.state.venus.terminatorCities[base.id]?.expansionModules).toBe(1);
    expect(result.state.venus.terminatorProjects[expansion.id]?.completedYear).toBe(25);
  });
});
