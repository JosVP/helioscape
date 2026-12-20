import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  ResearchOutpostConstructionProject, ResearchOutpostRecord, TerminatorConstructionProject,
} from '@app/core/models';
import {
  createCloudSettlementTestRecord, createOrdinarySettlementTestRecord,
  createTerminatorCityTestRecord,
} from '@app/core/testing/colonization-state-test-fixtures';
import { preparedColonizationContracts } from '@app/core/testing/colonization-test-data';
import { configureColonizationTest } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';
import { hasValidColonizationAggregatePopulation } from '@app/core/models/colonization-state-references.validation';
import { GameStateService } from '../game-state.service';

describe('v6 resident discriminant save round-trip', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('preserves ordinary, cloud, Terminator and outpost records with their catalog owners', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    configureColonizationTest('venus');
    const game = TestBed.inject(GameStateService);
    const year = game.gameYear();
    const terminatorDefinition = preparedColonizationContracts.terminator?.definition;
    const outpostSite = preparedColonizationContracts.outpostSites
      ?.find(catalog => catalog.planetId === 'venus')?.sites[0];
    if (!terminatorDefinition || !outpostSite) throw new Error('Expected prepared special-site catalogs');

    const ordinary = createOrdinarySettlementTestRecord('mars', { id: 'roundtrip-mars' });
    const cloud = createCloudSettlementTestRecord({ id: 'roundtrip-cloud' });
    const city = createTerminatorCityTestRecord({ id: 'roundtrip-terminator',
      routeId: terminatorDefinition.routeId, commissionedYear: year });
    const cityComponentIds = terminatorDefinition.basePackages.map(item => item.componentId);
    const cityProject: TerminatorConstructionProject = {
      kind: 'terminator_commission', id: 'roundtrip-terminator-project',
      cityId: city.id, name: city.name, routeId: city.routeId, startedYear: year,
      requiredComponentIds: cityComponentIds, completedComponentIds: cityComponentIds,
      completedYear: year,
    };
    const outpost: ResearchOutpostRecord = {
      kind: 'outpost', id: 'roundtrip-outpost', name: outpostSite.displayName, planetId: 'venus',
      siteId: outpostSite.definition.id, establishedYear: year, population: outpostSite.project.population,
      progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
      findings: outpostSite.findings.map(finding => ({
        id: finding.id, cultureEventId: finding.cultureEventId,
        dueYear: year + finding.yearsAfterCommissioning, completedYear: null,
      })),
    };
    const outpostProject: ResearchOutpostConstructionProject = {
      kind: 'outpost_construction', id: 'roundtrip-outpost-project',
      outpostId: outpost.id, siteId: outpost.siteId, name: outpost.name, planetId: 'venus',
      startedYear: year, requiredComponentId: outpostSite.componentId,
      completedComponentIds: [outpostSite.componentId], completedYear: year,
    };
    const state = game.colonization();
    game.setColonizationState({
      ...state,
      mars: { ...state.mars, settlements: { [ordinary.id]: ordinary } },
      venus: { ...state.venus, settlements: { [cloud.id]: cloud },
        cloudSettlementOperatingStates: { [cloud.id]: 'natural_buoyancy' },
        terminatorCities: { [city.id]: city }, terminatorProjects: { [cityProject.id]: cityProject },
        researchOutposts: { [outpost.id]: outpost },
        researchOutpostProjects: { [outpostProject.id]: outpostProject } },
    });

    const saved = game.serialise();
    expect(hasValidColonizationAggregatePopulation(saved.colonization, saved.planets)).toBe(true);
    expect(hasValidColonizationAggregatePopulation(saved.colonization, {
      ...saved.planets, mars: { ...saved.planets['mars'], population: 0 },
    })).toBe(false);
    game.reset();
    game.hydrate(saved);

    expect(game.serialise()).toEqual(saved);
  });
});
