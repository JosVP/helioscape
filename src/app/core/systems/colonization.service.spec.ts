import { describe, expect, it } from 'vitest';
import { marsColonization as marsJson, preparedColonizationContracts,
  venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import sharedJson from '../../../../public/data/colonization/shared.json';
import terraformingJson from '../../../../public/data/terraforming.json';
import planetsJson from '../../../../public/data/planets.json';
import marsMap from '../../../../public/data/ai/colonization/poc-geography/mars.json';
import venusMap from '../../../../public/data/ai/colonization/poc-geography/venus.json';
import type { ColonizationPlanetDefinition, ColonizationSharedData } from '@app/core/models';
import type { PlanetData, TerraformingData } from '@app/core/models';
import { parsePocGeographyMap } from '../models/colonization-poc-geography.validation';
import { createInitialPlanets } from '../services/game-state/game-state.factory';
import type { DataService } from '@app/core/services/data.service';
import type { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { createInitialColonization } from '@app/core/services/game-state/colonization-state.reducer';
import { createOrdinarySettlementTestRecord } from '@app/core/testing/colonization-state-test-fixtures';
import { makeTerraformingState } from './terraforming.service.spec-helpers';
import type { ResourceStore } from '@app/core/models';
import type { ColonizationAnnualInput } from './colonization/colonization-annual-input';
import type { ColonizationAnnualEconomyResult } from '../models/colonization-annual-economy.model';
import { applyColonizationAnnualSettlement } from '../services/game-state/colonization-annual-settlement.reducer';
import { productionRegionSize } from './colonization/colonization-production-consumption-test-fixtures';
import {
  processColonizationYear, reconcileColonizationUnlocks,
  type ColonizationYearGameState,
} from './colonization/colonization-year-processor';

const definitions = [marsJson, venusJson] as unknown as ColonizationPlanetDefinition[];
const tuning = sharedJson as unknown as ColonizationSharedData;
const terraforming = terraformingJson as unknown as TerraformingData;
const planets = createInitialPlanets(planetsJson as unknown as PlanetData[]);
const geography = {
  mars: parsePocGeographyMap(marsMap, definitions[0]),
  venus: parsePocGeographyMap(venusMap, definitions[1]),
};

describe('Colonization yearly runtime integration', () => {
  it('adds newly eligible Venus settlement types after the planet is already unlocked', () => {
    let state = createInitialColonization(definitions, 2033);
    state = { ...state, venus: { ...state.venus, isUnlocked: true,
      unlockedByPolicyId: 'venus_wild_controlled_cooling', unlockedSettlementTypes: ['cloud'] } };
    const resources: ResourceStore = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };
    const gameState: ColonizationYearGameState = {
      colonization: () => state,
      timelineRevision: () => 0,
      mercuryResources: () => resources,
      mercuryAvailableResources: () => resources,
      planets: () => planets,
      setColonizationState: next => { state = next; },
      setCrossPlanetFlag: () => {},
      commitColonizationAnnualSettlement: () => false,
      launchSettlerTransport: () => false,
      recordColonizationWithCulture: next => { state = next; },
    };
    const stableWildPath = { ...makeTerraformingState(), planetId: 'venus' as const,
      currentPhaseId: 'venus_phase_3_wild', completedPhaseIds: ['venus_phase_1_cooling'],
      activeAlwaysAvailableIds: ['venus_aa_daynight_mirrors'], venusOpeningDecision: 'wild' as const };

    reconcileColonizationUnlocks(gameState, createDataService() as DataService,
      { enableColonization: () => false } as DebugService, new EventBusService(), 2100,
      { venus: stableWildPath }, { missionAuthorised: false, impacted: false, impactYear: 0,
        lifeConfirmed: false, venusSolarDayResult: 0, venusOceanCoverageResult: 0 }, ['venus_cloud_settlement_descent']);

    expect(state.venus.unlockedSettlementTypes).toEqual(['cloud', 'surface']);
  });

  it('retains the unfunded shared-pool allocation when Fusion Drives completes', () => {
    let state = createInitialColonization(definitions, 2033);
    let resources: ResourceStore = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };
    const available: ResourceStore = { ...resources };
    let launchCalls = 0;
    const target = { kind: 'ordinary_founding' as const, planetId: 'mars' as const,
      projectId: 'project', settlementId: 'city', settlementName: 'City',
      regionId: 'mars_elysium', environment: 'surface' as const,
      primaryFocus: 'agriculture' as const, investmentPresetId: 'basic' as const };
    state = { ...state, mars: { ...state.mars, isUnlocked: true, unlockedByPolicyId: 'test',
      unlockedSettlementTypes: ['surface'] },
      earthSettlerPool: { ...state.earthSettlerPool, availableSettlers: 20_000,
        allocations: [{ id: 'allocation', target, settlers: 40_000,
          reservedCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, createdYear: 2033 }] } };
    const gameState: ColonizationYearGameState = {
      colonization: () => state,
      timelineRevision: () => 0,
      mercuryResources: () => resources,
      mercuryAvailableResources: () => available,
      planets: () => planets,
      setColonizationState: (next) => { state = next; },
      setCrossPlanetFlag: () => {},
      commitColonizationAnnualSettlement: (input: ColonizationAnnualInput,
        result: ColonizationAnnualEconomyResult) => {
        const applied = applyColonizationAnnualSettlement(state, resources, available, input, result);
        if (!applied.applied) return false;
        state = applied.colonization;
        resources = applied.resources;
        return true;
      },
      launchSettlerTransport: () => { launchCalls += 1; return true; },
      recordColonizationWithCulture: (next) => { state = next; },
    };

    processColonizationYear(gameState, createDataService() as DataService,
      { enableColonization: () => false } as DebugService, new EventBusService(),
      2033, {}, { missionAuthorised: false, impacted: false, impactYear: 0,
        lifeConfirmed: false, venusSolarDayResult: 0, venusOceanCoverageResult: 0 }, ['earth_fusion_drives']);

    expect(state.mars.earthSettlerTransits).toEqual([]);
    expect(launchCalls).toBe(0);
    expect(state.earthSettlerPool.allocations).toHaveLength(1);
    expect(state.earthSettlerPool.availableSettlers).toBe(20_000);
  });

  it('settles paid annual imports and credits whole natural growth atomically', () => {
    let state = createInitialColonization(definitions, 2033);
    let resources: ResourceStore = { commonOre: 100, rareMetals: 0, polarVolatiles: 100 };
    const available: ResourceStore = { ...resources };
    const settlement = createOrdinarySettlementTestRecord('mars', { id: 'elysium',
      population: 100_000 });
    state = { ...state, mars: { ...state.mars, isUnlocked: true, unlockedByPolicyId: 'test',
      unlockedSettlementTypes: ['surface'], lastSimulatedYear: 2033,
      settlements: { [settlement.id]: settlement } } };
    const gameState: ColonizationYearGameState = {
      colonization: () => state,
      timelineRevision: () => 0,
      mercuryResources: () => resources,
      mercuryAvailableResources: () => available,
      planets: () => planets,
      setColonizationState: (next) => { state = next; },
      setCrossPlanetFlag: () => {},
      commitColonizationAnnualSettlement: (input: ColonizationAnnualInput,
        result: ColonizationAnnualEconomyResult) => {
        const applied = applyColonizationAnnualSettlement(state, resources, available, input, result);
        if (!applied.applied) return false;
        state = applied.colonization;
        resources = applied.resources;
        return true;
      },
      launchSettlerTransport: () => false,
      recordColonizationWithCulture: (next) => { state = next; },
    };

    processColonizationYear(gameState, createDataService() as DataService,
      { enableColonization: () => false } as DebugService, new EventBusService(),
      2034, { mars: makeTerraformingState() },
      { missionAuthorised: false, impacted: false, impactYear: 0,
        lifeConfirmed: false, venusSolarDayResult: 0, venusOceanCoverageResult: 0 }, []);

    const grown = state.mars.settlements[settlement.id];
    expect(grown?.population).toBeGreaterThan(settlement.population);
    expect(grown?.progress.naturalGrowth).toBeGreaterThanOrEqual(0);
    expect(grown?.progress.naturalGrowth).toBeLessThan(1);
    expect(resources.commonOre).toBeLessThan(100);
    expect(state.mars.reserves.food).toBeGreaterThanOrEqual(0);
  });
});

function createDataService(): Pick<DataService, 'getAllColonizationPlanets' |
  'getColonizationShared' | 'getTransportUnlockNodeIds' | 'getCultureEvent'
  | 'getColonizationContractDefinitions' | 'getColonizationPlanet' | 'getTerraformingPlanet'
  | 'getColonizationMockRegionSize' | 'getColonizationPocGeography'> {
  return {
    getAllColonizationPlanets: () => definitions,
    getColonizationShared: () => tuning,
    getTransportUnlockNodeIds: () => ['earth_fusion_drives'],
    getCultureEvent: () => undefined,
    getColonizationContractDefinitions: () => preparedColonizationContracts,
    getColonizationPlanet: (planetId) => {
      const definition = definitions.find(item => item.planetId === planetId);
      if (!definition) throw new Error(`Missing colonization fixture: ${planetId}`);
      return definition;
    },
    getTerraformingPlanet: (planetId) => terraforming.planets[planetId],
    getColonizationMockRegionSize: (planetId, regionId) => productionRegionSize(1, planetId, regionId),
    getColonizationPocGeography: planetId => geography[planetId],
  };
}
