import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PreparedTerminatorCommissionClaim } from '../models/colonization-prepared-terminator-claim.model';
import type { PreparedTerminatorExpansionClaim } from '../models/colonization-prepared-terminator-claim.model';
import type {
  ColonizationPlanetDefinition, MercuryComponentDelivery, PlanetTerraformingState, SerializedGameState,
} from '@app/core/models';
import { DataService } from '../services/data.service';
import { GameLoopService } from '../services/game-loop.service';
import { GameStateService } from '../services/game-state.service';
import { preparedColonizationContracts, venusColonization } from '../testing/colonization-test-data';
import { getTerminatorMercuryComponent } from '../services/data/terminator-mercury-component';
import { parsePocGeographyMap } from '../models/colonization-poc-geography.validation';
import { makeTerraformingState } from './terraforming.service.spec-helpers';
import { advanceMercuryMonths, drainMercuryMonths, queueMercuryMonths, setupMercuryYear }
  from './mercury-build-year.spec-fixtures';
import venusMapJson from '../../../../public/data/ai/colonization/poc-geography/venus.json';

afterEach(() => {
  TestBed.resetTestingModule();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('Mercury real Terminator completion chronology', () => {
  it('holds paid fabrication while paused, then completes the base once after resume', () => {
    vi.useFakeTimers();
    const { state, origin } = setupMercuryYear(1);
    vi.spyOn(Date, 'now').mockRestore();
    while (state.mercuryBuildQueue().length > 0) state.shiftMercuryBuildQueue();
    const data = TestBed.inject(DataService);
    const originalComponent = data.getMercuryComponent.bind(data);
    vi.spyOn(data, 'getMercuryComponent').mockImplementation(id =>
      getTerminatorMercuryComponent(id, preparedColonizationContracts.terminator)
        ?? originalComponent(id));
    const venusDefinition = venusColonization as unknown as ColonizationPlanetDefinition;
    vi.spyOn(data, 'getColonizationPocGeography')
      .mockReturnValue(parsePocGeographyMap(venusMapJson, venusDefinition));
    const definition = preparedColonizationContracts.terminator?.definition;
    if (!definition) throw new Error('Expected prepared Terminator project definition');
    state.initPlanetTerraforming('venus', safeTerraforming());
    state.updateMercuryResources({ commonOre: 1_000, rareMetals: 1_000, polarVolatiles: 1_000 });
    const claim: PreparedTerminatorCommissionClaim = {
      kind: 'terminator_commission', funding: 'unfunded', projectId: 'paused-route-project',
      cityId: 'paused-route-city', name: 'Paused Terminus', planetId: 'venus',
      routeId: definition.routeId, claimedYear: origin,
    };
    expect(state.startVenusTerminatorCommission(claim)).toBe(true);

    const loop = TestBed.inject(GameLoopService);
    loop.start();
    const progress = state.mercuryBuildQueue()[0]?.progressYears;
    vi.advanceTimersByTime(loop.tickMs() * 4);
    TestBed.tick();
    expect(state.mercuryBuildQueue()[0]?.progressYears).toBe(progress);
    expect(state.colonization().venus.terminatorProjects[claim.projectId]?.completedComponentIds).toEqual([]);

    loop.resume();
    vi.advanceTimersByTime(loop.tickMs() * 32);
    TestBed.tick();
    expect(state.colonization().venus.terminatorCities[claim.cityId]?.population).toBe(0);
    expect(state.colonization().venus.terminatorProjects[claim.projectId]?.completedComponentIds)
      .toEqual(definition.basePackages.map(item => item.componentId));
    expect(state.mercuryComponentDeliveries()).toEqual([]);
  });

  it('matches stepped hydrated construction with coalesced fabrication and delivery', () => {
    const stepped = runConstruction(true);
    const coalesced = runConstruction(false);
    expect(coalesced).toEqual(stepped);
    expect(stepped.mercuryBuildQueue).toEqual([]);
    expect(stepped.colonization.venus.terminatorProjects['route-project']?.completedComponentIds)
      .toEqual(preparedColonizationContracts.terminator?.definition.basePackages
        .map(item => item.componentId));
    expect(stepped.colonization.venus.terminatorCities['route-city']).toMatchObject({
      id: 'route-city', commissionedYear: stepped.gameYear - 7, population: 0, expansionModules: 1,
    });
    expect(stepped.colonization.venus.terminatorProjects['module-project']?.completedComponentIds)
      .toEqual([preparedColonizationContracts.terminator?.definition.expansionComponentId]);
    expect(stepped.colonization.venus.cloudSettlementProjects).toEqual({});
    expect(stepped.mercuryBuildQueue).toEqual([]);
    expect(stepped.mercuryComponentDeliveries).toEqual([]);
  });
});

function runConstruction(hydrateEachYear: boolean): SerializedGameState {
  const { state, origin } = setupMercuryYear(1);
  while (state.mercuryBuildQueue().length > 0) state.shiftMercuryBuildQueue();
  const data = TestBed.inject(DataService);
  const originalComponent = data.getMercuryComponent.bind(data);
  vi.spyOn(data, 'getMercuryComponent').mockImplementation(id =>
    getTerminatorMercuryComponent(id, preparedColonizationContracts.terminator)
      ?? originalComponent(id));
  const venusDefinition = venusColonization as unknown as ColonizationPlanetDefinition;
  const geography = parsePocGeographyMap(venusMapJson, venusDefinition);
  vi.spyOn(data, 'getColonizationPocGeography').mockReturnValue(geography);
  const definition = preparedColonizationContracts.terminator?.definition;
  if (!definition) throw new Error('Expected prepared Terminator project definition');
  state.initPlanetTerraforming('venus', safeTerraforming());
  state.updateMercuryResources({ commonOre: 1_000, rareMetals: 1_000, polarVolatiles: 1_000 });
  const claim: PreparedTerminatorCommissionClaim = {
    kind: 'terminator_commission', funding: 'unfunded', projectId: 'route-project',
    cityId: 'route-city', name: 'Terminus', planetId: 'venus', routeId: definition.routeId,
    claimedYear: state.gameYear(),
  };
  if (!state.startVenusTerminatorCommission(claim)) {
    throw new Error('Expected the safe Terminator base commission to start');
  }
  TestBed.tick();

  advanceYears(state, 25, hydrateEachYear);
  const moduleClaim: PreparedTerminatorExpansionClaim = {
    kind: 'terminator_expansion', funding: 'unfunded', projectId: 'module-project',
    cityId: 'route-city', planetId: 'venus', routeId: definition.routeId,
    claimedYear: state.gameYear(),
  };
  if (!state.startVenusTerminatorExpansion(moduleClaim)) {
    throw new Error('Expected to fund one module after base delivery');
  }
  advanceYears(state, 7, hydrateEachYear);
  const firstComponentId = definition.basePackages[0]?.componentId;
  if (!firstComponentId) throw new Error('Expected first base package component');
  const duplicate: MercuryComponentDelivery = {
    id: 'replayed-base-delivery', componentId: firstComponentId, targetPlanet: 'venus',
    launchedYear: origin, launchedMonth: 0, arrivalYear: state.gameYear(), arrivalMonth: 0,
    projectId: 'route-project', projectKind: 'terminator',
  };
  state.addMercuryComponentDelivery(duplicate);
  const replaySave = state.serialise();
  state.reset();
  state.hydrate(replaySave);
  const beforeReplay = state.serialise();
  expect(state.completeVenusTerminatorComponent(duplicate,
    { year: state.gameYear(), month: 0 })).toEqual({ accepted: false, cityCreated: false });
  expect(state.serialise()).toEqual(beforeReplay);
  state.removeMercuryComponentDelivery(duplicate.id);
  expect(state.colonization().venus.cloudSettlementProjects).toEqual({});
  const save = { ...state.serialise(), saveTimestamp: 0 };
  TestBed.resetTestingModule();
  return save;
}

function advanceYears(state: ReturnType<typeof setupMercuryYear>['state'], years: number,
  hydrateEachYear: boolean): void {
  if (!hydrateEachYear) {
    queueMercuryMonths(state, years * 12);
    drainMercuryMonths();
    return;
  }
  for (let year = 0; year < years; year += 1) {
    advanceMercuryMonths(state, 12);
    const save = state.serialise();
    state.reset();
    state.hydrate(save);
    TestBed.tick();
  }
}

function safeTerraforming(): PlanetTerraformingState {
  return { ...makeTerraformingState(), planetId: 'venus',
    currentPhaseId: 'venus_phase_2_co2_removal', venusOpeningDecision: 'wild',
    completedPhaseIds: ['venus_phase_1_cooling'] };
}
