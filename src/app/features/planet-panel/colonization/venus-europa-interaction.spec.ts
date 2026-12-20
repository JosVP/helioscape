import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import planetsJson from '../../../../../public/data/planets.json';
import mercuryComponentsJson from '../../../../../public/data/mercury-components.json';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import authoredEconomy from '../../../../../public/data/colonization/economy.json';
import { venusColonization as venusJson, marsColonization as marsJson,
  preparedCloudSites, preparedColonizationContracts } from '@app/core/testing/colonization-test-data';
import { createCloudSettlementTestRecord } from '@app/core/testing/colonization-state-test-fixtures';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, MercuryComponent, PlanetData,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { getSettlementTier } from '@app/core/systems/colonization/colonization-tier';
import { authoredPopulationTuning, populationRegionSize } from '@app/core/systems/colonization/colonization-population-test-fixtures';
import { VenusCloudSettlementService } from '@app/core/systems/colonization/venus-cloud-settlement.service';

const tuning = sharedJson as unknown as ColonizationSharedData;
const venus = venusJson as unknown as ColonizationPlanetDefinition;
const definitions = [marsJson, venusJson] as unknown as ColonizationPlanetDefinition[];
const components = mercuryComponentsJson as unknown as MercuryComponent[];

describe('Europa-impact Venus colonization approval gates', () => {
  let gameState: GameStateService;
  let cloudSettlements: VenusCloudSettlementService;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [GameStateService, VenusCloudSettlementService,
      { provide: DataService, useValue: dataFake() }] });
    gameState = TestBed.inject(GameStateService);
    cloudSettlements = TestBed.inject(VenusCloudSettlementService);
    gameState.reset();
    gameState.setColonizationState({ ...gameState.colonization(), venus: {
      ...gameState.colonization().venus, isUnlocked: true,
      unlockedByPolicyId: 'venus_europa_impact_stabilized', unlockedSettlementTypes: ['cloud'],
    } });
    gameState.updateMercuryResources({ commonOre: 5000, rareMetals: 5000, polarVolatiles: 5000 });
  });

  afterEach(() => vi.restoreAllMocks());

  it('requires Earth settlers before founding a funded cloud project after Europa impact', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_000);
    const site = preparedCloudSites[0];
    if (!site) throw new Error('Expected prepared placeholder cloud site');
    const request = { name: 'Aphrodite', siteId: site.definition.id, primaryFocus: 'city' as const,
      settlers: 100_000, investmentPresetId: 'standard' as const };
    expect(site.authoringStatus).toBe('placeholder');
    expect(cloudSettlements.evaluateStart(request)).toMatchObject({
      isValid: false, reason: 'We reserve at least 10,000 Earth settlers for our cloud settlement.',
    });
    const before = gameState.serialise();
    expect(cloudSettlements.start(request)).toBe(false);
    expect(gameState.serialise()).toEqual(before);
    expect(Object.keys(gameState.colonization().venus.cloudSettlementProjects)).toHaveLength(0);
    expect(gameState.mercuryBuildQueue()).toHaveLength(0);
    const state = gameState.colonization();
    gameState.setColonizationState({ ...state, earthSettlerPool: {
      ...state.earthSettlerPool, availableSettlers: request.settlers,
    } });
    expect(cloudSettlements.evaluateStart(request)).toMatchObject({ isValid: true, reason: null });
    expect(cloudSettlements.start(request)).toBe(true);
    expect(Object.values(gameState.colonization().venus.cloudSettlementProjects))
      .toHaveLength(1);
    expect(gameState.colonization().earthSettlerPool.allocations).toHaveLength(1);
    expect(gameState.colonization().venus.settlements).toEqual({});
  });

  it('does not infer cloud development or underwater tier eligibility from population', () => {
    const cloud = createCloudSettlementTestRecord({ id: 'aphrodite', population: 300_000 });
    expect(getSettlementTier({ settlement: cloud, habitabilityStars: 3,
      regionSize: populationRegionSize(1, 'venus'),
      populationTuning: authoredPopulationTuning, economyTuning: authoredEconomy.economy }))
      .toEqual({ status: 'approval_required', reason: 'cloud_development' });
  });
});

function dataFake(): object {
  return {
    getAllPlanets: () => planetsJson as unknown as PlanetData[],
    getAllColonizationPlanets: () => definitions,
    getColonizationPlanet: (id: 'mars' | 'venus') => id === 'venus' ? venus : definitions[0],
    getColonizationShared: () => tuning,
    getColonizationContractDefinitions: () => preparedColonizationContracts,
    getMercuryComponent: (id: string) => components.find((component) => component.id === id),
    getMercuryDestination: () => ({ id: 'venus', displayName: 'Venus', transitYears: 1 }),
  };
}
