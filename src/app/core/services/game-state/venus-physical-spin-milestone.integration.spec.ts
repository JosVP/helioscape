import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ColonizationSharedData, PlanetBioComposerState, PlanetTerraformingState } from '@app/core/models';
import { DataService } from '../data.service';
import { GameStateService } from '../game-state.service';
import { buildColonizationAnnualInput } from '../../systems/colonization/colonization-annual-input';
import { settleColonizationAnnualEconomy } from '../../systems/colonization/colonization-annual-economy';
import { projectionMatchesPath } from '../../systems/colonization/colonization-projection';
import { configureColonizationTest } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';
import { createCloudSettlementTestRecord, createOrdinarySettlementTestRecord,
  createTerminatorCityTestRecord } from '../../testing/colonization-state-test-fixtures';
import { preparedColonizationContracts } from '../../testing/colonization-test-data';
import { configureAnnualScenario } from '../../systems/colonization/colonization-annual-equivalence.fixtures';
import { SimulationYearCoordinatorService } from '../../systems/simulation-year-coordinator.service';
import { makeTerraformingState } from '../../systems/terraforming.service.spec-helpers';
import terraformingJson from '../../../../../public/data/terraforming.json';
import sharedJson from '../../../../../public/data/colonization/shared.json';

afterEach(() => {
  TestBed.resetTestingModule();
  vi.restoreAllMocks();
});

describe('Venus physical spin milestone integration', () => {
  it.each([
    { impacted: false, mirrors: false, pendingMirrors: true, profileId: 'venus_unspun' },
    { impacted: false, mirrors: true, pendingMirrors: false, profileId: 'venus_spun' },
    { impacted: true, mirrors: false, pendingMirrors: false, profileId: 'venus_spun' },
  ])('uses the completed impact and operational mirrors: $profileId', ({ impacted, mirrors, pendingMirrors, profileId }) => {
    configureColonizationTest('venus');
    const game = TestBed.inject(GameStateService);
    const data = TestBed.inject(DataService);
    const definition = data.getTerraformingPlanet('venus');
    const phases = definition.phases.filter(phase => projectionMatchesPath(phase.pathVariant, 'wild_venus'));
    const final = [...phases].sort((left, right) => right.order - left.order)[0];
    if (!final) throw new Error('Missing final Wild Venus phase');
    const current = game.terraforming()['venus'];
    const completed: PlanetTerraformingState = { ...current, currentPhaseId: final.id,
      venusOpeningDecision: 'wild',
      activeAlwaysAvailableIds: mirrors ? ['venus_aa_daynight_mirrors'] : [],
      actionDeliveries: pendingMirrors ? [{ actionId: 'venus_aa_daynight_mirrors', kind: 'option',
        orderedYear: game.gameYear(), arrivalYear: game.gameYear() + 10 }] : [],
      completedPhaseIds: [...(definition.openingDecision ? [definition.openingDecision.id] : []),
        ...phases.filter(phase => phase.id !== final.id).map(phase => phase.id)] };
    const composer: PlanetBioComposerState = { planetId: 'venus', committed: true, slots: [],
      progressFraction: 1, progressStartYear: game.gameYear(), progressDurationYears: 20,
      firedMilestoneIds: [] };
    game.initPlanetTerraforming('venus', completed);
    game.setBioComposer({ venus: composer });
    game.updatePlanetEnvironment('venus', { solarDayEarthDays: 15 });
    game.authoriseEuropa(game.gameYear() + 10);
    if (impacted) game.setEuropaImpacted();

    const year = game.gameYear() + 1;
    const input = buildColonizationAnnualInput(game.colonization(), year, data,
      game.terraforming(), game.mercuryResources(), game.mercuryAvailableResources(), false);
    if (!input) throw new Error('Expected canonical annual input');
    const result = settleColonizationAnnualEconomy(input.query);
    if (result.status !== 'ready') throw new Error('Expected annual funding result');
    expect(game.commitColonizationAnnualSettlement(input, result)).toBe(true);

    expect(game.colonization().venus.milestoneHistory.terraformingCompletionAchievement).toEqual({
      year, profileId,
    });
    expect(game.cultureEventQueue().some(entry => entry.eventId === 'ce_venus_terraforming_complete')).toBe(true);
  });

  it('awards unspun Venus at the actual Terminator threshold and does not replay after hydration', () => {
    configureColonizationTest('venus');
    const game = TestBed.inject(GameStateService);
    const data = TestBed.inject(DataService);
    const definition = data.getTerraformingPlanet('venus');
    const path = definition.phases.filter(phase => projectionMatchesPath(phase.pathVariant, 'wild_venus'));
    const phase = path.find(candidate => candidate.id === 'venus_phase_4_water');
    if (!phase) throw new Error('Missing final water phase on Wild Venus path');
    const current = game.terraforming()['venus'];
    game.initPlanetTerraforming('venus', { ...current, currentPhaseId: phase.id,
      venusOpeningDecision: 'wild', activeAlwaysAvailableIds: [],
      stateFlags: current.stateFlags ?? {},
      completedPhaseIds: [...(definition.openingDecision ? [definition.openingDecision.id] : []),
        ...path.filter(candidate => candidate.order < phase.order).map(candidate => candidate.id)] });
    game.updatePlanetEnvironment('venus', { waterCoveragePercent: 50 });
    const terminatorRouteId = preparedColonizationContracts.terminator?.definition.routeId;
    if (!terminatorRouteId) throw new Error('Missing provisional Terminator route fixture');
    const cloud = createCloudSettlementTestRecord({ id: 'milestone-cloud', population: 900_000 });
    const agriculture = createOrdinarySettlementTestRecord('venus', { id: 'milestone-agriculture',
      regionId: 'venus_ishtar_highlands', primaryFocus: 'agriculture', population: 2_800_000 });
    const city = createOrdinarySettlementTestRecord('venus', { id: 'milestone-city',
      regionId: 'venus_aphrodite_basin', environment: 'underwater', primaryFocus: 'city',
      population: 2_700_000 });
    const terminator = createTerminatorCityTestRecord({ id: 'milestone-terminator',
      routeId: terminatorRouteId, population: 600_000 });
    const state = game.colonization();
    game.setColonizationState({ ...state, venus: { ...state.venus, isUnlocked: true,
      unlockedSettlementTypes: ['cloud', 'surface', 'terminator'],
      settlements: { [cloud.id]: cloud, [agriculture.id]: agriculture, [city.id]: city },
      capitalSettlementId: agriculture.id, terminatorCities: { [terminator.id]: terminator },
      cloudSettlementOperatingStates: { [cloud.id]: 'natural_buoyancy' } } });

    const firstYear = game.gameYear() + 1;
    commitAnnualSettlement(game, data, firstYear);
    expect(game.colonization().venus.milestoneHistory.civilizationAchievement)
      .toEqual({ year: firstYear, profileId: 'venus_unspun' });
    expect(game.cultureEventQueue().filter(entry => entry.eventId === 'ce_venus_civilization'))
      .toHaveLength(1);

    const snapshot = game.serialise();
    game.reset();
    game.hydrate(snapshot);
    commitAnnualSettlement(game, data, firstYear + 1);
    expect(game.colonization().venus.milestoneHistory.civilizationAchievement)
      .toEqual({ year: firstYear, profileId: 'venus_unspun' });
    expect(game.cultureEventQueue().filter(entry => entry.eventId === 'ce_venus_civilization'))
      .toHaveLength(1);
  });

  it('matches annual Terminator awards across hydrated steps and coalesced catch-up', () => {
    vi.spyOn(Math, 'random').mockReturnValue(1);
    const stepped = runTerminatorAnnualScenario(true);
    const caughtUp = runTerminatorAnnualScenario(false);
    expect(caughtUp).toEqual(stepped);
    expect(stepped.colonization.venus.milestoneHistory.civilizationAchievement)
      .toEqual({ year: stepped.gameYear - 2, profileId: 'venus_unspun' });
    expect(stepped.cultureEventQueue.filter(entry => entry.eventId === 'ce_venus_civilization'))
      .toHaveLength(1);
  });
});

function commitAnnualSettlement(game: GameStateService, data: DataService, year: number): void {
  const input = buildColonizationAnnualInput(game.colonization(), year, data,
    game.terraforming(), game.mercuryResources(), game.mercuryAvailableResources(), false,
    { planets: game.planets(), venusImpactComplete: game.europaState().impacted });
  if (!input) throw new Error('Expected canonical annual input');
  const result = settleColonizationAnnualEconomy(input.query);
  if (result.status !== 'ready') throw new Error('Expected annual funding result');
  if (!game.commitColonizationAnnualSettlement(input, result)) {
    throw new Error(`Could not commit annual settlement for ${year}`);
  }
}

function runTerminatorAnnualScenario(hydrateEachYear: boolean): ReturnType<GameStateService['serialise']> {
  const { game, coordinator } = configureAnnualScenario();
  const data = TestBed.inject(DataService);
  vi.spyOn(data, 'getTerraformingPlanet').mockImplementation(planetId =>
    terraformingJson.planets[planetId] as ReturnType<typeof data.getTerraformingPlanet>);
  vi.spyOn(data, 'getColonizationShared').mockReturnValue(sharedJson as unknown as ColonizationSharedData);
  const definition = data.getTerraformingPlanet('venus');
  const path = definition.phases.filter(phase => projectionMatchesPath(phase.pathVariant, 'wild_venus'));
  const phase = path.find(candidate => candidate.id === 'venus_phase_4_water');
  if (!phase) throw new Error('Missing final water phase on Wild Venus path');
  const current = game.terraforming()['venus'] ?? { ...makeTerraformingState(), planetId: 'venus' };
  game.initPlanetTerraforming('venus', { ...current, currentPhaseId: phase.id,
    venusOpeningDecision: 'wild', activeAlwaysAvailableIds: [],
    stateFlags: current.stateFlags ?? {},
    completedPhaseIds: [...(definition.openingDecision ? [definition.openingDecision.id] : []),
      ...path.filter(candidate => candidate.order < phase.order).map(candidate => candidate.id)] });
  game.updatePlanetEnvironment('venus', { waterCoveragePercent: 50 });
  const routeId = preparedColonizationContracts.terminator?.definition.routeId;
  if (!routeId) throw new Error('Missing provisional Terminator route fixture');
  const cloud = createCloudSettlementTestRecord({ id: 'milestone-cloud', population: 900_000 });
  const agriculture = createOrdinarySettlementTestRecord('venus', { id: 'milestone-agriculture',
    regionId: 'venus_ishtar_highlands', primaryFocus: 'agriculture', population: 2_800_000 });
  const city = createOrdinarySettlementTestRecord('venus', { id: 'milestone-city',
    regionId: 'venus_aphrodite_basin', environment: 'underwater', primaryFocus: 'city',
    population: 2_700_000 });
  const terminator = createTerminatorCityTestRecord({ id: 'milestone-terminator',
    routeId, population: 600_000 });
  const state = game.colonization();
  game.setColonizationState({ ...state, venus: { ...state.venus, isUnlocked: true,
    unlockedSettlementTypes: ['cloud', 'surface', 'terminator'],
    settlements: { [cloud.id]: cloud, [agriculture.id]: agriculture, [city.id]: city },
    capitalSettlementId: agriculture.id, terminatorCities: { [terminator.id]: terminator },
    cloudSettlementOperatingStates: { [cloud.id]: 'natural_buoyancy' } } });

  const years = hydrateEachYear ? 1 : 3;
  const repeats = hydrateEachYear ? 3 : 1;
  for (let index = 0; index < repeats; index += 1) {
    game.recordSimulationClock(0, years * 12);
    coordinator.drainPendingMonths();
    TestBed.tick();
    if (hydrateEachYear) {
      const save = game.serialise();
      game.reset();
      game.hydrate(save);
      TestBed.tick();
      coordinator.synchronize();
    }
  }
  return { ...game.serialise(), saveTimestamp: 0 };
}
