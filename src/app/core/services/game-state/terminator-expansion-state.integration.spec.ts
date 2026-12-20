import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ColonizationState, MercuryComponentDelivery } from '@app/core/models';
import type { PreparedTerminatorExpansionClaim } from '../../models/colonization-prepared-terminator-claim.model';
import { createTerminatorCityTestRecord } from '../../testing/colonization-state-test-fixtures';
import { preparedColonizationContracts } from '../../testing/colonization-test-data';
import { configureColonizationTest } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';
import { getPreparedTerminatorCapacity } from '../../systems/colonization/colonization-prepared-terminator-capacity';
import { getTerminatorMercuryComponent } from '../data/terminator-mercury-component';
import { DataService } from '../data.service';
import { GameStateService } from '../game-state.service';

describe('root Terminator expansion transaction', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('funds at most two pending modules, round-trips them, and adds beds only at delivery', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    const { game, city, definition, year } = setup();
    expect(game.startVenusTerminatorExpansion(claim('module-one', city.id, definition.routeId, year))).toBe(true);
    const first = game.serialise();
    expect(game.startVenusTerminatorExpansion(claim('module-one', city.id, definition.routeId, year))).toBe(false);
    expect(game.serialise()).toEqual(first);
    expect(game.startVenusTerminatorExpansion(claim('module-two', city.id, definition.routeId, year))).toBe(true);
    const funded = game.serialise();
    expect(funded.colonization.venus.terminatorProjects['module-one']).toMatchObject({
      kind: 'terminator_expansion', completedYear: null, requiredComponentIds: [definition.expansionComponentId],
    });
    expect(funded.mercuryBuildQueue.filter(item => item.projectKind === 'terminator')).toEqual([
      expect.objectContaining({ id: 'terminator-order:module-one:expansion',
        componentId: definition.expansionComponentId, targetPlanet: 'venus', projectId: 'module-one',
        paidCost: definition.expansion.mercuryCost, totalYears: 6 }),
      expect.objectContaining({ id: 'terminator-order:module-two:expansion',
        componentId: definition.expansionComponentId, targetPlanet: 'venus', projectId: 'module-two',
        paidCost: definition.expansion.mercuryCost, totalYears: 6 }),
    ]);
    expect(funded.mercuryResources).toEqual({ commonOre: 100_000 - 300,
      rareMetals: 100_000 - 120, polarVolatiles: 100_000 - 40 });
    expect(funded.colonization.annualResourceLedger?.oneTimePurchases).toEqual({
      commonOre: 300, rareMetals: 120, polarVolatiles: 40,
    });
    expect(capacity(game, city.id, definition)).toBe(definition.basePopulationCapacity);
    expect(game.startVenusTerminatorExpansion(claim('module-three', city.id, definition.routeId, year))).toBe(false);
    expect(game.serialise()).toEqual(funded);

    game.reset();
    game.hydrate(funded);
    expect(game.serialise()).toEqual(funded);
    expect(capacity(game, city.id, definition)).toBe(definition.basePopulationCapacity);
    const queued = game.shiftMercuryBuildQueue();
    expect(queued?.projectId).toBe('module-one');
    const delivery: MercuryComponentDelivery = {
      id: 'module-one-delivery', componentId: definition.expansionComponentId,
      targetPlanet: 'venus', launchedYear: year, launchedMonth: 0,
      arrivalYear: year, arrivalMonth: 0, projectId: 'module-one', projectKind: 'terminator',
    };
    game.addMercuryComponentDelivery(delivery);
    expect(game.completeVenusTerminatorComponent(delivery, { year, month: 0 }))
      .toEqual({ accepted: true, cityCreated: false });
    const delivered = game.serialise();
    expect(game.completeVenusTerminatorComponent(delivery, { year, month: 0 }))
      .toEqual({ accepted: false, cityCreated: false });
    expect(game.serialise()).toEqual(delivered);
    game.removeMercuryComponentDelivery(delivery.id);
    expect(game.colonization().venus.terminatorCities[city.id]?.expansionModules).toBe(1);
    expect(capacity(game, city.id, definition)).toBe(definition.basePopulationCapacity
      + definition.expansionPopulationCapacity);
    const completed = game.serialise();
    expect(game.startVenusTerminatorExpansion(claim('module-three', city.id, definition.routeId, year)))
      .toBe(false);
    expect(game.serialise()).toEqual(completed);
    game.reset();
    game.hydrate(completed);
    expect(game.serialise()).toEqual(completed);
    expect(capacity(game, city.id, definition)).toBe(definition.basePopulationCapacity
      + definition.expansionPopulationCapacity);
  });

  it('rejects insufficient funding without changing project, queue, ledger or resources', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    const { game, city, definition, year } = setup();
    const stock = game.mercuryResources();
    game.updateMercuryResources({ commonOre: -stock.commonOre, rareMetals: -stock.rareMetals,
      polarVolatiles: -stock.polarVolatiles });
    const before = game.serialise();
    expect(game.startVenusTerminatorExpansion(claim('unfunded-module', city.id,
      definition.routeId, year))).toBe(false);
    expect(game.serialise()).toEqual(before);
  });

  it('rejects missing, duplicate or mismatched pending module deliveries', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    const { game, city, definition, year } = setup();
    expect(game.startVenusTerminatorExpansion(claim('orphaned-module', city.id,
      definition.routeId, year))).toBe(true);
    const delivery: MercuryComponentDelivery = { id: 'duplicate', componentId: definition.expansionComponentId,
      targetPlanet: 'venus', launchedYear: year, launchedMonth: 0, arrivalYear: year + 1,
      arrivalMonth: 0, projectId: 'orphaned-module', projectKind: 'terminator' };
    game.addMercuryComponentDelivery(delivery);
    const duplicate = game.serialise();
    expect(game.startVenusTerminatorExpansion(claim('replacement-module', city.id, definition.routeId, year))).toBe(false);
    expect(game.serialise()).toEqual(duplicate);
    game.removeMercuryComponentDelivery(delivery.id);
    expect(game.shiftMercuryBuildQueue()?.projectId).toBe('orphaned-module');
    game.addMercuryComponentDelivery({ ...delivery, targetPlanet: 'mars' });
    expect(game.startVenusTerminatorExpansion(claim('replacement-module', city.id, definition.routeId, year))).toBe(false);
    game.removeMercuryComponentDelivery(delivery.id);
    const before = game.serialise();
    expect(game.startVenusTerminatorExpansion(claim('replacement-module', city.id,
      definition.routeId, year))).toBe(false);
    expect(game.serialise()).toEqual(before);
  });
  it('accepts a second module while the first paid module is in transit', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    const { game, city, definition, year } = setup();
    expect(game.startVenusTerminatorExpansion(claim('first-module', city.id, definition.routeId, year)))
      .toBe(true);
    expect(game.shiftMercuryBuildQueue()?.projectId).toBe('first-module');
    game.addMercuryComponentDelivery({
      id: 'first-module-delivery', componentId: definition.expansionComponentId,
      targetPlanet: 'venus', launchedYear: year, launchedMonth: 0,
      arrivalYear: year + 1, arrivalMonth: 0, projectId: 'first-module', projectKind: 'terminator',
    });
    const inTransit = game.serialise();
    game.reset();
    game.hydrate(inTransit);

    expect(game.startVenusTerminatorExpansion(claim('second-module', city.id, definition.routeId, year)))
      .toBe(true);
    expect(capacity(game, city.id, definition)).toBe(definition.basePopulationCapacity);
    expect(game.mercuryBuildQueue()).toHaveLength(1);
    expect(game.mercuryComponentDeliveries()).toHaveLength(1);
    const funded = game.serialise();
    expect(game.startVenusTerminatorExpansion(claim('third-module', city.id, definition.routeId, year)))
      .toBe(false);
    expect(game.serialise()).toEqual(funded);
  });

  it('rejects a module ID reserved by an outer-world outpost', () => {
    const { game, city, definition, year } = setup();
    const site = preparedColonizationContracts.outpostSites
      ?.find(catalog => catalog.planetId === 'jupiter')?.sites[0];
    if (!site) throw new Error('Expected Jupiter outpost site');
    const state = game.colonization();
    const project = { kind: 'outpost_construction' as const, id: 'outer-project',
      outpostId: 'outer-outpost', siteId: site.definition.id, name: site.displayName,
      planetId: 'jupiter' as const, startedYear: year, requiredComponentId: site.componentId,
      completedComponentIds: [], completedYear: null };
    game.setColonizationState({ ...state, outerWorldResearchOutposts: {
      ...state.outerWorldResearchOutposts, jupiter: { ...state.outerWorldResearchOutposts.jupiter,
        researchOutpostProjects: { [project.id]: project } } } });
    const before = game.serialise();
    for (const id of [project.id, project.outpostId]) {
      expect(game.startVenusTerminatorExpansion(claim(id, city.id, definition.routeId, year))).toBe(false);
      expect({ ...game.serialise(), saveTimestamp: before.saveTimestamp }).toEqual(before);
    }
  });
});

function setup() {
  configureColonizationTest('venus');
  const data = TestBed.inject(DataService);
  const getCatalogComponent = data.getMercuryComponent.bind(data);
  const definition = preparedColonizationContracts.terminator?.definition;
  if (!definition) throw new Error('Expected prepared Terminator project definition');
  vi.spyOn(data, 'getMercuryComponent').mockImplementation(id =>
    getTerminatorMercuryComponent(id, preparedColonizationContracts.terminator)
      ?? getCatalogComponent(id));
  const game = TestBed.inject(GameStateService);
  const year = game.gameYear();
  const city = createTerminatorCityTestRecord({ id: 'expanded-city', name: 'Terminus',
    routeId: definition.routeId, commissionedYear: year, population: 100_000 });
  const componentIds = definition.basePackages.map(item => item.componentId);
  const project = { kind: 'terminator_commission' as const, id: 'base-project',
    cityId: city.id, name: city.name, routeId: city.routeId, startedYear: year,
    requiredComponentIds: componentIds, completedComponentIds: componentIds, completedYear: year };
  const current = game.colonization();
  const state: ColonizationState = { ...current, venus: { ...current.venus,
    terminatorCities: { [city.id]: city }, terminatorProjects: { [project.id]: project } } };
  game.setColonizationState(state);
  game.beginAnnualMercuryAccounting(year);
  return { game, city, definition, year };
}

function claim(projectId: string, cityId: string, routeId: string, claimedYear: number):
PreparedTerminatorExpansionClaim {
  return { kind: 'terminator_expansion', funding: 'unfunded', projectId,
    cityId, planetId: 'venus', routeId, claimedYear };
}

function capacity(game: GameStateService, cityId: string,
  definition: NonNullable<typeof preparedColonizationContracts.terminator>['definition']): number {
  const city = game.colonization().venus.terminatorCities[cityId];
  if (!city) throw new Error('Expected Terminator city');
  const result = getPreparedTerminatorCapacity({ definition, city, pendingExpansions: [] });
  if (result.status !== 'ready') throw new Error('Expected approved Terminator capacity');
  return result.value;
}
