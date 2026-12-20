import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import planetsJson from '../../../../../public/data/planets.json';
import terraformingJson from '../../../../../public/data/terraforming.json';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import {
  marsColonization, preparedColonizationContracts, venusColonization,
} from '@app/core/testing/colonization-test-data';
import { createCloudSettlementTestRecord } from '@app/core/testing/colonization-state-test-fixtures';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, PlanetData, TerraformingData,
  PlanetTerraformingState, VenusSettlementTransitionState,
} from '@app/core/models';
import { DataService } from '../data.service';
import { GameStateService } from '../game-state.service';
import { ColonizationUiStateService } from '../colonization-ui-state.service';
import { getVenusTransitionExecutionReasons }
  from '@app/core/systems/colonization/venus-transition-execution-policy';
import { getPocGeography } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';

const definitions = [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[];
const shared = sharedJson as unknown as ColonizationSharedData;
const terraforming = terraformingJson as unknown as TerraformingData;

describe('Venus transition funding boundary', () => {
  let gameState: GameStateService;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [GameStateService, ColonizationUiStateService,
      { provide: DataService, useValue: {
        getAllPlanets: () => planetsJson as unknown as PlanetData[],
        getPlanet: (id: string) => (planetsJson as unknown as PlanetData[])
          .find(planet => planet.id === id),
        getAllColonizationPlanets: () => definitions,
        getColonizationPlanet: (id: 'mars' | 'venus') =>
          definitions.find(definition => definition.planetId === id),
        getColonizationShared: () => shared,
        getColonizationContractDefinitions: () => preparedColonizationContracts,
        getTerraformingPlanet: (id: 'mars' | 'venus') => terraforming.planets[id],
        getColonizationRegion: (planetId: 'mars' | 'venus', regionId: string) =>
          definitions.find(definition => definition.planetId === planetId)?.regions
            .find(region => region.id === regionId),
        getColonizationPocGeography: () => ({ ...getPocGeography('venus'), venusLandingSites: [] }),
      } }] });
    gameState = TestBed.inject(GameStateService);
    gameState.reset();
    gameState.initPlanetTerraforming('venus', venusTerraformingState());
  });

  it('rejects landing without a validated safe site before debiting', () => {
    const city = createCloudSettlementTestRecord({ id: 'venus-test-cloud', population: 973_750 });
    const initial = gameState.colonization();
    gameState.setColonizationState({ ...initial, venus: { ...initial.venus,
      settlements: { [city.id]: city } } });
    gameState.updateMercuryResources({ commonOre: 500, rareMetals: 100, polarVolatiles: 50 });
    const capability = venusColonization.cloudSettlements?.transitionCapabilities
      .find(item => item.path === 'terrestrial');
    if (!capability) throw new Error('Missing terrestrial transition capability');
    gameState.unlockTech('venus_cloud_settlement_descent');
    const planned: VenusSettlementTransitionState = {
      capabilityId: capability.id, path: 'terrestrial', status: 'planned',
      destinationRegionId: 'venus_ishtar_highlands', destinationEnvironment: 'surface',
      committedYear: null, completionYear: null,
      completedYear: null, cost: capability.cost,
    };

    expect(gameState.planVenusSettlementTransition(city.id, {
      ...planned, cost: { ...capability.cost, commonOre: 0 },
    })).toBe(false);
    expect(gameState.planVenusSettlementTransition(city.id, planned)).toBe(true);

    const committed: VenusSettlementTransitionState = { ...planned, status: 'committed',
      committedYear: gameState.gameYear(),
      completionYear: gameState.gameYear() + capability.durationYears };
    const before = gameState.mercuryResources();
    expect(gameState.commitVenusSettlementTransition(city.id, {
      ...committed, completionYear: (committed.completionYear ?? 0) + 1,
    })).toBe(false);
    expect(gameState.commitVenusSettlementTransition(city.id, {
      ...committed, cost: { ...capability.cost, commonOre: 0 },
    })).toBe(false);
    expect(gameState.mercuryResources()).toEqual(before);
    expect(gameState.colonization().annualResourceLedger).toBeNull();

    expect(gameState.commitVenusSettlementTransition(city.id, committed)).toBe(false);
    expect(gameState.mercuryResources()).toEqual(before);
    expect(gameState.colonization().annualResourceLedger).toBeNull();
    expect(gameState.colonization().venus.venusTransitions[city.id]).toEqual(planned);
  });

  it('rejects a root commit when current research requirements are not met', () => {
    const city = createCloudSettlementTestRecord({ id: 'venus-gated-cloud', population: 973_750 });
    const initial = gameState.colonization();
    gameState.setColonizationState({ ...initial, venus: { ...initial.venus,
      settlements: { [city.id]: city } } });
    gameState.updateMercuryResources({ commonOre: 500, rareMetals: 100, polarVolatiles: 50 });
    const capability = venusColonization.cloudSettlements?.transitionCapabilities
      .find(item => item.path === 'terrestrial');
    if (!capability) throw new Error('Missing terrestrial transition capability');
    const planned: VenusSettlementTransitionState = {
      capabilityId: capability.id, path: 'terrestrial', status: 'planned',
      destinationRegionId: 'venus_ishtar_highlands', destinationEnvironment: 'surface',
      committedYear: null, completionYear: null,
      completedYear: null, cost: capability.cost,
    };
    expect(gameState.planVenusSettlementTransition(city.id, planned)).toBe(true);

    const committed: VenusSettlementTransitionState = { ...planned, status: 'committed',
      committedYear: gameState.gameYear(),
      completionYear: gameState.gameYear() + capability.durationYears };
    const before = gameState.mercuryResources();

    expect(gameState.commitVenusSettlementTransition(city.id, committed)).toBe(false);
    expect(gameState.mercuryResources()).toEqual(before);
    expect(gameState.colonization().venus.venusTransitions[city.id]).toEqual(planned);
  });

  it('rejects marine descent without a validated local site even when fully funded', () => {
    gameState.updatePlanetEnvironment('venus', { waterCoveragePercent: 50 });
    const city = createCloudSettlementTestRecord({ id: 'venus-marine-cloud' });
    const initial = gameState.colonization();
    gameState.setColonizationState({ ...initial, venus: { ...initial.venus,
      settlements: { [city.id]: city } } });
    gameState.updateMercuryResources({ commonOre: 1_000, rareMetals: 1_000, polarVolatiles: 1_000 });
    const capability = definitions.find(definition => definition.planetId === 'venus')
      ?.cloudSettlements?.transitionCapabilities
      .find(item => item.path === 'marine');
    if (!capability) throw new Error('Missing marine transition capability');
    for (const tech of capability.requiredTechIds) gameState.unlockTech(tech);
    const planned: VenusSettlementTransitionState = {
      capabilityId: capability.id, path: 'marine', status: 'planned',
      destinationRegionId: 'venus_aphrodite_basin', destinationEnvironment: 'underwater',
      committedYear: null, completionYear: null,
      completedYear: null, cost: capability.cost,
    };
    expect(gameState.planVenusSettlementTransition(city.id, planned)).toBe(true);
    const before = gameState.mercuryResources();
    expect(getVenusTransitionExecutionReasons({
      capability, destinationEnvironment: planned.destinationEnvironment,
      settlementId: city.id, settlement: city, state: gameState.colonization().venus,
      destinationRegionId: planned.destinationRegionId, data: TestBed.inject(DataService),
      terraforming: { ...gameState.terraforming()['venus'],
        activeAlwaysAvailableIds: ['venus_aa_daynight_mirrors'] },
      planet: gameState.planets()['venus'],
      completedTechs: gameState.completedTechs(), europaImpacted: gameState.europaState().impacted,
      availableResources: gameState.mercuryAvailableResources(),
    })).toContain('We need to finish Venus branch stabilization before landing.');
    expect(gameState.commitVenusSettlementTransition(city.id, {
      ...planned, status: 'committed', committedYear: gameState.gameYear(),
      completionYear: gameState.gameYear() + capability.durationYears,
    })).toBe(false);
    expect(gameState.mercuryResources()).toEqual(before);
    expect(gameState.colonization().venus.venusTransitions[city.id]).toEqual(planned);
  });
});

function venusTerraformingState(): PlanetTerraformingState {
  return {
    planetId: 'venus',
    currentPhaseId: 'venus_phase_3_wild',
    phaseStartYear: 2033,
    effectivePhaseDuration: 100,
    activeChoiceIds: [],
    activeBoostIds: [],
    activeAlwaysAvailableIds: [],
    venusOpeningDecision: 'wild',
    sliderValues: {},
    pendingPhaseEvent: null,
    firedPhaseEventIds: [],
    crossPlanetFlagsSet: [],
    completedPhaseIds: [],
    completedPhaseYears: {},
    stateFlags: {},
    dysonShadeInTransit: [],
    asteroidDeliveries: [],
    actionDeliveries: [],
    waterLevelKm3: 0, controlledWater: null,
  };
}
