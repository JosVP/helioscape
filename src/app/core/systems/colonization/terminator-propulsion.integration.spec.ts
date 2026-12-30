import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  CultureEvent, MercuryComponent, ResearchNode, TechNode, TerminatorCityRecord,
} from '@app/core/models';
import { DataService } from '../../services/data.service';
import { GameLoopService } from '../../services/game-loop.service';
import { CultureEventService } from '../culture-event.service';
import { ResearchService } from '../research.service';
import { TechTreeService } from '../tech-tree.service';
import { createTerminatorPropulsionState } from './terminator-propulsion.reducer';
import { TerminatorPropulsionService } from './terminator-propulsion.service';
import { advanceMercuryMonths, setupMercuryYear } from '../mercury-build-year.spec-fixtures';
import { preparedColonizationContracts } from '../../testing/colonization-test-data';
import { isCurrentSerializedGameState } from '../../services/save-schema';
import { mercuryOpeningFixture } from '../../services/save.spec-fixtures';
import mercuryComponents from '../../../../../public/data/mercury-components.json';
import cultureEvents from '../../../../../public/data/culture-events.json';
import researchNodes from '../../../../../public/data/research-tracks.json';

afterEach(() => {
  TestBed.resetTestingModule();
  vi.restoreAllMocks();
});

describe('Terminator propulsion paid repair delivery', () => {
  it('shows a priority, non-pausing failure modal and resolves its choice over a phase pause', () => {
    const { state, origin } = setupMercuryYear(1);
    const data = TestBed.inject(DataService);
    state.updateMercuryResources({ commonOre: -50, rareMetals: -10, polarVolatiles: -5 });
    vi.spyOn(data, 'getMercuryComponent').mockImplementation(id =>
      mercuryComponents.find(component => component.id === id) as MercuryComponent | undefined);
    vi.spyOn(data, 'getCultureEvent').mockImplementation(id =>
      cultureEvents.find(event => event.id === id) as CultureEvent | undefined);
    const definition = preparedColonizationContracts.terminator?.definition;
    if (!definition) throw new Error('Expected the authored Terminator definition');
    const city: TerminatorCityRecord = {
      kind: 'terminator', id: 'priority-city', name: 'Twilight', planetId: 'venus',
      routeId: definition.routeId, commissionedYear: origin, expansionModules: 0, population: 0,
      progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
      propulsion: { ...createTerminatorPropulsionState(origin), nextFailureYear: origin },
    };
    const current = state.colonization();
    state.setColonizationState({ ...current, venus: { ...current.venus,
      terminatorCities: { [city.id]: city } } });
    const gameLoop = TestBed.inject(GameLoopService);
    gameLoop.pauseFor('phase-choice');
    const modal = TestBed.inject(CultureEventService);
    modal.queueOccurrence({ eventId: 'ce_automation_what_do_humans_do',
      occurrenceId: 'ordinary-modal', context: { kind: 'global' }, priority: false });
    modal.showEvent('ordinary-modal');
    expect(modal.currentEvent()?.id).toBe('ce_automation_what_do_humans_do');
    TestBed.inject(TerminatorPropulsionService).processYear(origin);

    expect(modal.currentEvent()).toMatchObject({
      id: 'ce_terminator_propulsion_failure', priority: true, pauseGame: false,
    });
    expect(modal.currentEvent()?.choices.map(choice => choice.id)).toEqual(['ce_tpf_repair']);
    expect(modal.currentEvent()?.choices[0]?.label).toContain(
      'total 100 common ore, 40 rare metals, 10 polar volatiles');
    expect(modal.currentEvent()?.choices[0]?.label).toContain(
      'paid now 50 common ore, 40 rare metals, 10 polar volatiles');
    expect(modal.currentEvent()?.choices[0]?.label).toContain(
      'remaining debt 50 common ore, 0 rare metals, 0 polar volatiles');
    expect(state.cultureEventQueue().find(entry => entry.occurrenceId === 'ordinary-modal')?.wasInterrupted)
      .toBe(true);
    expect(gameLoop.isPauseReasonActive('phase-choice')).toBe(true);
    const failedCity = state.colonization().venus.terminatorCities[city.id];
    if (!failedCity) throw new Error('Expected the commissioned Terminator city');
    state.setColonizationState({ ...state.colonization(), venus: {
      ...state.colonization().venus, terminatorCities: { [city.id]: { ...failedCity,
        propulsion: { ...failedCity.propulsion, robustResearchCompletedYear: origin } } },
    } });
    expect(modal.currentEvent()?.choices.map(choice => choice.id))
      .toEqual(['ce_tpf_repair', 'ce_tpf_upgrade']);
    expect(modal.currentEvent()?.choices[1]?.label).toContain(
      'total 300 common ore, 120 rare metals, 30 polar volatiles');
    expect(modal.currentEvent()?.choices[1]?.label).toContain(
      'paid now 50 common ore, 90 rare metals, 30 polar volatiles');
    expect(modal.currentEvent()?.choices[1]?.label).toContain(
      'remaining debt 250 common ore, 30 rare metals, 0 polar volatiles');
    const action = modal.currentAction();
    if (!action) throw new Error('Expected the propulsion failure action');
    modal.applyChoice({ id: 'ce_tpf_repair', label: 'We commission the repair',
      tag: '', effects: [] }, action);
    expect(state.colonization().venus.terminatorCities[city.id]?.propulsion.orders)
      .toMatchObject([{ kind: 'repair', stage: 'funding',
        debt: { commonOre: 50, rareMetals: 0, polarVolatiles: 0 } }]);
    expect(gameLoop.isPauseReasonActive('phase-choice')).toBe(true);
  });

  it('unlocks, completes 25 years of research through the annual processor, then enables upgrade choice', () => {
    const { state, origin } = setupMercuryYear(1);
    const data = TestBed.inject(DataService);
    vi.spyOn(data, 'getMercuryComponent').mockImplementation(id =>
      mercuryComponents.find(component => component.id === id) as MercuryComponent | undefined);
    const authored = researchNodes.find(node => node.id === 'venus_robust_terminator_propulsion');
    if (!authored) throw new Error('Expected the authored robust propulsion research node');
    const researchNode = authored as unknown as ResearchNode;
    vi.spyOn(data, 'getResearchNode').mockImplementation(id =>
      id === researchNode.id ? researchNode : undefined);
    vi.spyOn(data, 'getTechNode').mockImplementation(id =>
      id === researchNode.id ? researchNode as unknown as TechNode : undefined);
    const definition = preparedColonizationContracts.terminator?.definition;
    if (!definition) throw new Error('Expected the authored Terminator definition');
    const city: TerminatorCityRecord = {
      kind: 'terminator', id: 'research-city', name: 'Twilight', planetId: 'venus',
      routeId: definition.routeId, commissionedYear: origin, expansionModules: 0, population: 0,
      progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
      propulsion: { ...createTerminatorPropulsionState(origin), nextFailureYear: origin },
    };
    const current = state.colonization();
    state.setColonizationState({ ...current, venus: { ...current.venus,
      terminatorCities: { [city.id]: city } } });
    expect(state.failDueVenusTerminatorPropulsion(origin)).not.toBeNull();
    expect(state.earthFlags()['venus_terminator_propulsion_failure']).toBe(true);
    const techTree = TestBed.inject(TechTreeService);
    expect(techTree.canUnlock('venus', researchNode.id)).toBe(true);

    const snapshot = state.serialise();
    state.hydrate({ ...snapshot, planetUnlocks: { ...snapshot.planetUnlocks,
      mercury: mercuryOpeningFixture(origin) } });
    expect(state.startResearch(researchNode.id, 'venus')).toBe(true);
    const research = TestBed.inject(ResearchService);
    research.processYear(origin + 24);
    expect(state.completedTechs()).not.toContain(researchNode.id);
    research.processYear(origin + 25);
    expect(state.completedResearchYears()[researchNode.id]).toBe(origin + 25);
    expect(state.colonization().venus.terminatorCities[city.id]?.propulsion.robustResearchCompletedYear)
      .toBe(origin + 25);
    expect(state.startTerminatorPropulsionOrder(city.id, 'upgrade', 'research-upgrade', origin + 25))
      .toBe(true);
  });

  it('applies annual Mercury mining to the earliest propulsion debt before inventory', () => {
    const { state, origin, processor } = setupMercuryYear(1);
    while (state.mercuryBuildQueue().length > 0) state.shiftMercuryBuildQueue();
    const data = TestBed.inject(DataService);
    vi.spyOn(data, 'getMercuryComponent').mockImplementation(id =>
      mercuryComponents.find(component => component.id === id) as MercuryComponent | undefined);
    const definition = preparedColonizationContracts.terminator?.definition;
    if (!definition) throw new Error('Expected the authored Terminator definition');
    const city: TerminatorCityRecord = {
      kind: 'terminator', id: 'mining-debt-city', name: 'Twilight', planetId: 'venus',
      routeId: definition.routeId, commissionedYear: origin, expansionModules: 0, population: 0,
      progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
      propulsion: { ...createTerminatorPropulsionState(origin), failedUnit: 0,
        failureCount: 1, firstFailureYear: origin, robustResearchAvailableYear: origin,
        nextFailureYear: null },
    };
    const current = state.colonization();
    state.setColonizationState({ ...current, venus: { ...current.venus,
      terminatorCities: { [city.id]: city } } });
    state.updateMercuryResources({ commonOre: -100, rareMetals: -100, polarVolatiles: -100 });
    expect(state.startTerminatorPropulsionOrder(city.id, 'repair', 'mining-repair', origin)).toBe(true);
    const previousPurchases = state.colonization().annualResourceLedger?.oneTimePurchases;
    if (!previousPurchases) throw new Error('Expected annual resource accounting to be initialized');
    vi.spyOn(state, 'mercuryResourceRates').mockReturnValue({
      commonOre: 100, rareMetals: 50, polarVolatiles: 10,
    });

    processor.processYear(origin);

    expect(state.mercuryResources()).toEqual({ commonOre: 0, rareMetals: 10, polarVolatiles: 0 });
    expect(state.colonization().venus.terminatorCities[city.id]?.propulsion.orders[0])
      .toMatchObject({ stage: 'fabricating', paid: { commonOre: 100, rareMetals: 40, polarVolatiles: 10 } });
    expect(state.mercuryBuildQueue()).toMatchObject([{
      projectId: 'mining-repair', projectKind: 'terminator_propulsion',
    }]);
    expect(state.colonization().annualResourceLedger).toMatchObject({
      miningProduction: { commonOre: 100, rareMetals: 50, polarVolatiles: 10 },
      oneTimePurchases: { commonOre: previousPurchases.commonOre + 100,
        rareMetals: previousPurchases.rareMetals + 40,
        polarVolatiles: previousPurchases.polarVolatiles + 10 },
    });
  });

  it('prioritizes debt, fabricates on Mercury, delivers to Venus and round-trips the order', () => {
    const { state, origin } = setupMercuryYear(1);
    while (state.mercuryBuildQueue().length > 0) state.shiftMercuryBuildQueue();
    const data = TestBed.inject(DataService);
    vi.spyOn(data, 'getMercuryComponent').mockImplementation(id =>
      mercuryComponents.find(component => component.id === id) as MercuryComponent | undefined);
    const definition = preparedColonizationContracts.terminator?.definition;
    if (!definition) throw new Error('Expected the authored Terminator definition');
    const city: TerminatorCityRecord = {
      kind: 'terminator', id: 'propulsion-city', name: 'Twilight', planetId: 'venus',
      routeId: definition.routeId, commissionedYear: origin, expansionModules: 0, population: 0,
      progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
      propulsion: { ...createTerminatorPropulsionState(origin, () => 0.5),
        failedUnit: 0, failureCount: 1, firstFailureYear: origin,
        robustResearchAvailableYear: origin, nextFailureYear: null },
    };
    const project = {
      kind: 'terminator_commission' as const, id: 'propulsion-commission', cityId: city.id,
      name: city.name, routeId: city.routeId, startedYear: origin,
      requiredComponentIds: definition.basePackages.map(item => item.componentId),
      completedComponentIds: definition.basePackages.map(item => item.componentId), completedYear: origin,
    };
    const current = state.colonization();
    state.setColonizationState({ ...current, venus: { ...current.venus,
      terminatorCities: { [city.id]: city }, terminatorProjects: { [project.id]: project } } });
    state.updateMercuryResources({ commonOre: -80, rareMetals: -100, polarVolatiles: -90 });

    expect(state.startTerminatorPropulsionOrder(city.id, 'repair', 'repair-one', origin)).toBe(true);
    expect(state.colonization().venus.terminatorCities[city.id]?.propulsion.orders[0]).toMatchObject({
      stage: 'funding', paid: { commonOre: 20, rareMetals: 0, polarVolatiles: 10 },
      debt: { commonOre: 80, rareMetals: 40, polarVolatiles: 0 },
    });
    expect(state.mercuryBuildQueue()).toEqual([]);

    state.enqueueMercuryComponent({ id: 'refundable-work', componentId: 'odn', targetPlanet: 'mars',
      paidCost: { commonOre: 80, rareMetals: 10, polarVolatiles: 0 },
      progressYears: 0, totalYears: 1 });
    expect(state.cancelMercuryQueueEntry('refundable-work')).toBe(true);
    expect(state.mercuryResources()).toEqual({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 });
    expect(state.colonization().venus.terminatorCities[city.id]?.propulsion.orders[0]?.debt)
      .toEqual({ commonOre: 0, rareMetals: 30, polarVolatiles: 0 });

    state.updateMercuryResources({ commonOre: 80, rareMetals: 50, polarVolatiles: 0 });
    expect(state.mercuryResources()).toEqual({ commonOre: 80, rareMetals: 20, polarVolatiles: 0 });
    expect(state.mercuryBuildQueue()).toMatchObject([{
      componentId: 'venus_terminator_repair', targetPlanet: 'venus',
      totalYears: 4, projectId: 'repair-one', projectKind: 'terminator_propulsion',
    }]);
    expect(state.colonization().venus.terminatorCities[city.id]?.propulsion.orders[0]?.stage)
      .toBe('fabricating');

    const repairQueueSave = state.serialise();
    expect(isCurrentSerializedGameState(repairQueueSave)).toBe(true);
    state.reset();
    state.hydrate(repairQueueSave);
    expect(state.serialise()).toEqual(repairQueueSave);
    advanceMercuryMonths(state, 4 * 12);
    expect(state.mercuryBuildQueue()).toEqual([]);
    expect(state.mercuryComponentDeliveries()).toHaveLength(1);
    expect(state.colonization().venus.terminatorCities[city.id]?.propulsion.orders[0]?.stage)
      .toBe('in_transit');
    const delivery = state.mercuryComponentDeliveries()[0];
    if (!delivery) throw new Error('Missing repair delivery');
    expect(state.completeVenusTerminatorPropulsionOrder({
      ...delivery, componentId: 'venus_terminator_robust_upgrade',
    }, state.gameYear())).toBe(false);
    const repairTransitSave = state.serialise();
    expect(isCurrentSerializedGameState(repairTransitSave)).toBe(true);
    state.reset();
    state.hydrate(repairTransitSave);
    advanceMercuryMonths(state, 12);
    const repaired = state.colonization().venus.terminatorCities[city.id];
    expect(repaired?.propulsion).toMatchObject({
      failedUnit: null, orders: [{ stage: 'complete', completedYear: state.gameYear() }],
    });
    expect(state.mercuryComponentDeliveries()).toEqual([]);
    expect(repaired?.propulsion.nextFailureYear).toBeGreaterThanOrEqual(state.gameYear() + 100);
    expect(repaired?.propulsion.nextFailureYear).toBeLessThanOrEqual(state.gameYear() + 200);

    const earlyResearchYear = state.gameYear() + 24;
    expect(state.startTerminatorPropulsionOrder(city.id, 'upgrade', 'early-upgrade', earlyResearchYear))
      .toBe(false);
    advanceMercuryMonths(state, 20 * 12);
    const researchCompletionYear = state.gameYear();
    expect(researchCompletionYear).toBe(origin + 25);
    state.completeVenusTerminatorPropulsionResearch(researchCompletionYear);
    expect(state.colonization().venus.terminatorCities[city.id]?.propulsion.robustResearchCompletedYear)
      .toBe(researchCompletionYear);
    const propulsion = TestBed.inject(TerminatorPropulsionService);
    expect(propulsion.canChoose(city.id, 'upgrade')).toBe(true);
    expect(state.startTerminatorPropulsionOrder(city.id, 'upgrade', 'repair-one', researchCompletionYear))
      .toBe(false);
    expect(state.startTerminatorPropulsionOrder(city.id, 'upgrade', 'upgrade-one', researchCompletionYear))
      .toBe(true);
    expect(state.startTerminatorPropulsionOrder(city.id, 'upgrade', 'upgrade-two', researchCompletionYear))
      .toBe(false);

    const save = state.serialise();
    expect(isCurrentSerializedGameState(save)).toBe(true);
    state.reset();
    state.hydrate(save);
    expect(state.serialise()).toEqual(save);

    state.updateMercuryResources({ commonOre: 1_000, rareMetals: 1_000, polarVolatiles: 1_000 });
    expect(state.mercuryBuildQueue()).toMatchObject([{
      componentId: 'venus_terminator_robust_upgrade', targetPlanet: 'venus',
      projectId: 'upgrade-one', projectKind: 'terminator_propulsion', totalYears: 6,
    }]);
    const upgradeQueueSave = state.serialise();
    expect(isCurrentSerializedGameState(upgradeQueueSave)).toBe(true);
    state.reset();
    state.hydrate(upgradeQueueSave);
    advanceMercuryMonths(state, 7 * 12);
    const upgraded = state.colonization().venus.terminatorCities[city.id];
    expect(upgraded?.propulsion).toMatchObject({
      upgraded: true, failedUnit: null, nextFailureYear: null,
      orders: [{ kind: 'repair', stage: 'complete' }, { kind: 'upgrade', stage: 'complete' }],
    });
    expect(state.mercuryBuildQueue()).toEqual([]);
    expect(state.mercuryComponentDeliveries()).toEqual([]);
    const upgradedSave = state.serialise();
    expect(isCurrentSerializedGameState(upgradedSave)).toBe(true);
    state.reset();
    state.hydrate(upgradedSave);
    expect(state.serialise()).toEqual(upgradedSave);
  });
});
