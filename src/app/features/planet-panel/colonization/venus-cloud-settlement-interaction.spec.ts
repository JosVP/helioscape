import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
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

describe('Venus cloud-settlement interaction gates', () => {
  let gameState: GameStateService;
  let service: VenusCloudSettlementService;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [GameStateService, VenusCloudSettlementService,
      { provide: DataService, useValue: dataFake() }] });
    gameState = TestBed.inject(GameStateService);
    service = TestBed.inject(VenusCloudSettlementService);
    gameState.reset();
    const state = gameState.colonization();
    gameState.setColonizationState({ ...state,
      earthSettlerPool: { ...state.earthSettlerPool, availableSettlers: 20_000 },
      venus: { ...state.venus, isUnlocked: true, unlockedByPolicyId: 'venus_wild_controlled_cooling',
        unlockedSettlementTypes: ['cloud'] } });
    gameState.updateMercuryResources({ commonOre: 20_000, rareMetals: 20_000,
      polarVolatiles: 20_000 });
  });

  it('quotes component costs and separately reserves funded passenger support', () => {
    const resources = gameState.mercuryResources();
    const site = preparedCloudSites[0];
    if (!site) throw new Error('Expected a prepared cloud site');
    const request = { name: 'Cloud Test', siteId: site.definition.id,
      primaryFocus: 'agriculture' as const, settlers: 10_000, investmentPresetId: 'standard' as const };
    const quote = service.evaluateStart(request);
    expect(site.authoringStatus).toBe('placeholder');
    expect(quote).toMatchObject({ isValid: true,
      componentCost: { commonOre: 170, rareMetals: 160, polarVolatiles: 40 } });
    expect(quote.totalCost.commonOre)
      .toBe(quote.componentCost.commonOre + quote.passengerSupportCost.commonOre);
    expect(service.start(request)).toBe(true);
    expect(service.projects()).toHaveLength(1);
    expect(gameState.mercuryBuildQueue()).toHaveLength(3);
    expect(gameState.colonization().earthSettlerPool.allocations).toHaveLength(1);
    expect(gameState.mercuryResources()).not.toEqual(resources);
  });

  it('does not infer cloud development tiers from population or placeholder site traits', () => {
    const cloud = createCloudSettlementTestRecord({ population: 1_000_000 });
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
