import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import planetsJson from '../../../../../public/data/planets.json';
import jupiterPlanetJson from '../../../../../public/data/planets/jupiter.json';
import saturnPlanetJson from '../../../../../public/data/planets/saturn.json';
import uranusPlanetJson from '../../../../../public/data/planets/uranus.json';
import neptunePlanetJson from '../../../../../public/data/planets/neptune.json';
import plutoPlanetJson from '../../../../../public/data/planets/pluto.json';
import terraformingJson from '../../../../../public/data/terraforming.json';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import marsGeography from '../../../../../public/data/ai/colonization/poc-geography/mars.json';
import venusGeography from '../../../../../public/data/ai/colonization/poc-geography/venus.json';
import {
  marsColonization, preparedColonizationContracts, venusColonization,
} from '@app/core/testing/colonization-test-data';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, PlanetData, RegionalOrCloudSettlementRecord,
  TerraformingData,
} from '@app/core/models';
import { DataService } from '../data.service';
import { GameStateService } from '../game-state.service';
import { ColonizationDebugControlsService } from '../../systems/colonization-debug-controls.service';
import { ColonizationDebugService } from '../../systems/colonization-debug.service';
import { ColonizationService } from '../../systems/colonization.service';
import { SettlementIdentityService } from '../../systems/settlement-identity.service';
import { ColonizationUiStateService } from '../colonization-ui-state.service';
import { DebugService } from '../debug.service';
import { NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER } from '../../systems/simulation-test-providers';

const definitions = [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[];
const shared = sharedJson as unknown as ColonizationSharedData;
const terraforming = terraformingJson as unknown as TerraformingData;

describe('root v6 resident save round-trip', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('preserves secondary allocation and aggregate population through reset and hydration', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    const game = configureGame();
    const state = game.colonization();
    const settlement: RegionalOrCloudSettlementRecord = {
      kind: 'ordinary', id: 'roundtrip-colony', name: 'Roundtrip Colony', planetId: 'mars',
      regionId: 'mars_elysium', environment: 'surface', primaryFocus: 'agriculture',
      foundedYear: 2033, population: 5,
      secondaryFocus: { focus: 'city', activationPrimaryPopulation: 5, assignedPopulation: 0,
        splitRemainder: 0 },
      progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
    };
    game.setColonizationState({ ...state, mars: { ...state.mars,
      settlements: { [settlement.id]: settlement } } });

    expect(game.setColonizationSettlementPopulation('mars', settlement.id, 10)).toBe(true);
    expect(game.colonization().mars.settlements[settlement.id]).toMatchObject({
      population: 10, secondaryFocus: { activationPrimaryPopulation: 5,
        assignedPopulation: 3, splitRemainder: 2 },
    });
    expect(game.planets()['mars'].population).toBe(10);
    const snapshot = game.serialise();

    game.reset();
    const resetState = game.colonization();
    expect(game.planets()['mars'].population).toBe(Object.values(resetState.mars.settlements)
      .reduce((total, resident) => total + resident.population, 0));
    game.hydrate(snapshot);

    expect(game.serialise()).toEqual(snapshot);
    expect(game.planets()['mars'].population).toBe(10);
    expect(game.colonization().mars.settlements[settlement.id]).toMatchObject({
      population: 10, secondaryFocus: { activationPrimaryPopulation: 5,
        assignedPopulation: 3, splitRemainder: 2 },
    });
  });

  it('synchronizes aggregate population during hydration without mutating its input', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    const game = configureGame();
    const before = game.serialise();
    const invalid = { ...before, planets: { ...before.planets,
      mars: { ...before.planets['mars'], population: 1 } } };

    game.hydrate(invalid);
    expect(invalid.planets['mars'].population).toBe(1);
    expect(game.serialise()).toEqual(before);
  });

  it('reserves pool allocations and retained flights before editing cloud population', () => {
    const game = configureGame();
    const cloud = createCloudSettlement();
    const target = { kind: 'existing_settlement', planetId: 'venus', settlementId: cloud.id } as const;
    const allocation = { id: 'pending', target, settlers: 300_000,
      reservedCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 }, createdYear: 2033 };
    const transit = { id: 'flight', allocationId: 'flight-allocation', target, settlers: 200_000,
      paidCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 }, launchedYear: 2033,
      arrivalYear: 2040, propulsionMode: 'chemical' as const };
    const current = game.colonization();
    game.setColonizationState({ ...current,
      earthSettlerPool: { ...current.earthSettlerPool, allocations: [allocation] },
      venus: { ...current.venus, settlements: { [cloud.id]: cloud },
        earthSettlerTransits: [transit],
        cloudSettlementOperatingStates: { [cloud.id]: 'natural_buoyancy' } } });
    const hardCapacity = definitions.find(item => item.planetId === 'venus')
      ?.cloudSettlements?.population.hardCapacity;
    if (!hardCapacity) throw new Error('Expected authored cloud capacity');
    const availableCapacity = hardCapacity - allocation.settlers - transit.settlers;

    expect(game.setColonizationSettlementPopulation('venus', cloud.id, availableCapacity)).toBe(true);
    const afterAcceptedEdit = game.colonization();
    expect(afterAcceptedEdit.venus.settlements[cloud.id]?.population).toBe(availableCapacity);
    expect(afterAcceptedEdit.earthSettlerPool.allocations).toEqual([allocation]);
    expect(afterAcceptedEdit.venus.earthSettlerTransits).toEqual([transit]);
    expect(game.setColonizationSettlementPopulation('venus', cloud.id, availableCapacity + 1)).toBe(false);
    expect(game.colonization()).toBe(afterAcceptedEdit);
  });

  it('debug edits fail closed when incoming reservation counts are invalid', () => {
    const game = configureGame();
    const controls = TestBed.inject(ColonizationDebugControlsService);
    const cloud = createCloudSettlement();
    const current = game.colonization();
    const target = { kind: 'existing_settlement', planetId: 'venus', settlementId: cloud.id } as const;
    const invalidAllocation = { id: 'invalid', target, settlers: -1,
      reservedCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, createdYear: 2033 };
    const transit = { id: 'retained-flight', allocationId: 'flight-allocation', target, settlers: 10_000,
      paidCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 }, launchedYear: 2033,
      arrivalYear: 2040, propulsionMode: 'chemical' as const };
    game.setColonizationState({ ...current,
      earthSettlerPool: { ...current.earthSettlerPool, allocations: [invalidAllocation] },
      venus: { ...current.venus, settlements: { [cloud.id]: cloud },
        earthSettlerTransits: [transit],
        cloudSettlementOperatingStates: { [cloud.id]: 'natural_buoyancy' } } });
    const before = game.colonization();

    expect(controls.setSettlement('venus', cloud.id, 200_000)).toBe(false);
    expect(game.colonization()).toBe(before);
    expect(game.colonization().venus.earthSettlerTransits).toEqual([transit]);
  });

  it('reports unresolved annual growth as unavailable instead of zero', () => {
    const game = configureGame();
    const settlement: RegionalOrCloudSettlementRecord = {
      kind: 'ordinary', id: 'growth-unavailable', name: 'Growth Unavailable', planetId: 'mars',
      regionId: 'mars_elysium', environment: 'surface', primaryFocus: 'agriculture',
      foundedYear: 2033, population: 100_000, secondaryFocus: null,
      progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
    };
    const current = game.colonization();
    game.setColonizationState({ ...current, mars: { ...current.mars,
      settlements: { [settlement.id]: settlement } } });

    const inspection = TestBed.inject(ColonizationDebugService).inspect('mars');
    const entry = inspection?.regions.find(item => item.regionId === settlement.regionId);
    expect(entry?.annualGrowthRate).toBeNull();
  });
});

function configureGame(): GameStateService {
  TestBed.configureTestingModule({ providers: [GameStateService, ColonizationUiStateService,
    ColonizationDebugControlsService,
    ColonizationDebugService,
    { provide: DebugService, useValue: { debugEnabled: signal(true).asReadonly() } },
    { provide: ColonizationService, useValue: { getUnlockEvaluation: () => ({ isUnlocked: false }),
      evaluateFounding: () => null } },
    { provide: SettlementIdentityService, useValue: { tags: () => [], timeline: () => [] } },
    NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER,
    { provide: DataService, useValue: {
      getAllPlanets: () => [...planetsJson, jupiterPlanetJson, saturnPlanetJson,
        uranusPlanetJson, neptunePlanetJson, plutoPlanetJson] as unknown as PlanetData[],
      getPlanet: (id: string) => ([...planetsJson, jupiterPlanetJson, saturnPlanetJson,
        uranusPlanetJson, neptunePlanetJson, plutoPlanetJson] as unknown as PlanetData[])
        .find(planet => planet.id === id),
      getAllColonizationPlanets: () => definitions,
      getColonizationPlanet: (id: 'mars' | 'venus') =>
        definitions.find(definition => definition.planetId === id),
      getColonizationPocGeography: (id: 'mars' | 'venus') => id === 'mars' ? marsGeography : venusGeography,
      getColonizationShared: () => shared,
      getColonizationContractDefinitions: () => preparedColonizationContracts,
      getColonizationMockRegionSize: () => null,
      getColonizationPopulationTuning: () => preparedColonizationContracts.population,
      getColonizationEconomyTuning: () => preparedColonizationContracts.economy,
      getColonizationNaturalGrowthTuning: () => preparedColonizationContracts.naturalGrowth,
      getColonizationSettlementFocuses: () => preparedColonizationContracts.focuses,
      getTerraformingPlanet: (id: 'mars' | 'venus') => terraforming.planets[id],
    } }] });
  const game = TestBed.inject(GameStateService);
  game.reset();
  return game;
}

function createCloudSettlement(): Extract<RegionalOrCloudSettlementRecord, { kind: 'cloud' }> {
  return { kind: 'cloud', id: 'cloud-roundtrip', name: 'Cloud Colony', planetId: 'venus',
    siteId: 'venus-cloud-site-north', primaryFocus: 'agriculture', foundedYear: 2033,
    population: 100_000,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
}
