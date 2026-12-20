import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import planetsJson from '../../../../../public/data/planets.json';
import terraformingJson from '../../../../../public/data/terraforming.json';
import {
  marsColonization as marsJson, preparedColonizationContracts,
  venusColonization as venusJson,
} from '@app/core/testing/colonization-test-data';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import type {
  ColonizationCommitment, ColonizationPlanetDefinition, ColonizationSharedData, ColonizationState, PlanetData,
  TerraformingData,
  RegionalOrCloudSettlementRecord,
} from '@app/core/models';
import { DataService } from '../data.service';
import { GameStateService } from '../game-state.service';
import { ColonizationUiStateService } from '../colonization-ui-state.service';
import { grantAnnualEarthSettlers } from '@app/core/systems/colonization/colonization-settler-pool';
import { buildColonizationAnnualInput } from '../../systems/colonization/colonization-annual-input';
import { settleColonizationAnnualEconomy } from '../../systems/colonization/colonization-annual-economy';

const definitions = [marsJson, venusJson] as unknown as ColonizationPlanetDefinition[];
const shared = sharedJson as unknown as ColonizationSharedData;
const terraforming = terraformingJson as unknown as TerraformingData;

describe('GameStateService colonization persistence', () => {
  let gameState: GameStateService;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [GameStateService, ColonizationUiStateService,
      { provide: DataService, useValue: {
      getAllPlanets: () => planetsJson as unknown as PlanetData[],
      getPlanet: (id: string) => (planetsJson as unknown as PlanetData[])
        .find((planet) => planet.id === id),
      getAllColonizationPlanets: () => definitions,
      getColonizationPlanet: (id: 'mars' | 'venus') => definitions.find(definition => definition.planetId === id),
      getColonizationShared: () => shared,
      getColonizationContractDefinitions: () => preparedColonizationContracts,
      getTerraformingPlanet: (id: 'mars' | 'venus') => terraforming.planets[id],
    } }] });
    gameState = TestBed.inject(GameStateService);
    gameState.reset();
  });

  it('does not serialize local projection selection', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    const before = gameState.serialise();
    const uiState = TestBed.inject(ColonizationUiStateService);
    uiState.activate('mars');
    uiState.selectRegion('mars', 'mars_arcadia');
    uiState.selectProjectionPhase('mars_phase_4_water');
    expect(gameState.serialise()).toEqual(before);
  });

  it('resets colonization to exact authored empty state', () => {
    gameState.reset();
    expect(gameState.colonization()['mars']).not.toHaveProperty('availableSettlers');
    expect(gameState.colonization().earthSettlerPool.availableSettlers).toBe(0);
    expect(gameState.colonization()['mars'].settlements).toEqual({});
    expect(gameState.colonization()['mars'].lastSimulatedYear).toBe(2033);
  });

  it('synchronizes aggregate PlanetState population through authoritative mutation', () => {
    const state = withSettlement(gameState.colonization(), makeSettlement(123_456));
    gameState.setColonizationState(state);
    expect(gameState.planets()['mars'].population).toBe(123_456);
    gameState.setColonizationSettlementPopulation('mars', 'mars_elysium_city', 500_000);
    expect(gameState.planets()['mars'].population).toBe(500_000);
    expect(gameState.visibleResearchSlots().some((slot) => slot.id === 'mars_colony')).toBe(true);
  });

  it('rejects a stale founding invoice before spending or reserving settlers', () => {
    const state = gameState.colonization();
    gameState.setColonizationState({ ...state, mars: { ...state.mars, isUnlocked: true,
      unlockedByPolicyId: 'test', unlockedSettlementTypes: ['surface'] } });
    const commitment: ColonizationCommitment = {
      id: 'founding:stale:2033', kind: 'founding', planetId: 'mars', settlementId: 'stale',
      settlementName: 'Stale Quote', regionId: 'mars_elysium', environment: 'surface',
      primaryFocus: 'agriculture', settlersCommitted: 10_000, investmentPresetId: 'basic',
      mercuryCost: { commonOre: 999, rareMetals: 999, polarVolatiles: 999 },
      startedYear: 2033, completionYear: 2034,
    };
    const before = gameState.mercuryResources();
    expect(gameState.commitColonizationAction(commitment)).toBe(false);
    expect(gameState.mercuryResources()).toEqual(before);
    expect(gameState.colonization().earthSettlerPool.availableSettlers).toBe(0);
    expect(gameState.colonization().mars.commitments).toHaveLength(0);
  });

  it('rebuilds annual inputs from root snapshots before committing economic results', () => {
    const data = TestBed.inject(DataService);
    const state = gameState.colonization();
    const resources = gameState.mercuryResources();
    const available = gameState.mercuryAvailableResources();
    const input = buildColonizationAnnualInput(state, 2034, data, gameState.terraforming(),
      resources, available, false);
    if (!input) throw new Error('Expected canonical annual input');
    const funding = settleColonizationAnnualEconomy(input.query);
    expect(gameState.commitColonizationAnnualSettlement(input, funding)).toBe(true);
    expect(gameState.colonization().mars.reserves).toEqual({ food: 0, minerals: 0, components: 0 });
    if (funding.status === 'ready') {
      expect(gameState.colonization().annualResourceLedger?.colonyImports).toEqual(funding.payment);
      expect(gameState.colonization().annualResourceLedger?.colonyImportPaymentsByPlanet)
        .toEqual(Object.fromEntries(funding.planets.map(planet => [planet.planetId, planet.payment])));
    }
  });

  it('round-trips the exact shared-pool schema without local settlers or pending commitments', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    const settlement = makeSettlement(10_000);
    const state = withSettlement(gameState.colonization(), settlement);
    gameState.setColonizationState({ ...state, earthSettlerPool: {
      ...state.earthSettlerPool, availableSettlers: 25_000,
    } });
    const snapshot = gameState.serialise();
    gameState.reset();
    gameState.hydrate(snapshot);
    expect(gameState.serialise()).toEqual(snapshot);
    expect(gameState.colonization()['mars'].commitments).toHaveLength(0);
    expect(gameState.colonization()['mars']).not.toHaveProperty('availableSettlers');
  });

  it('round-trips funded allocations, in-flight settlers, and arrival support receipts', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    const settlement = makeSettlement(25_000);
    const target = { kind: 'existing_settlement', planetId: 'mars', settlementId: settlement.id } as const;
    const state = withSettlement(gameState.colonization(), settlement);
    gameState.setColonizationState({
      ...state,
      earthSettlerPool: {
        ...state.earthSettlerPool,
        availableSettlers: 5_000,
        allocations: [{
          id: 'pending-allocation',
          target,
          settlers: 3_000,
          reservedCost: { commonOre: 3, rareMetals: 2, polarVolatiles: 0 },
          createdYear: 2040,
        }],
      },
      mars: {
        ...state.mars,
        fundedSupportCohorts: [
          { id: 'founding-support', settlementId: settlement.id, source: 'founding',
            arrivalYear: 2033, residentCount: 10_000 },
          { id: 'arrival-support', settlementId: settlement.id, source: 'settler_arrival',
            arrivalYear: 2039, residentCount: 5_000 },
        ],
        earthSettlerTransits: [{
          id: 'mars-transit',
          allocationId: 'in-flight-allocation',
          target,
          settlers: 4_000,
          paidCost: { commonOre: 4, rareMetals: 1, polarVolatiles: 0 },
          launchedYear: 2040,
          arrivalYear: 2042,
          propulsionMode: 'chemical',
        }],
      },
    });

    const snapshot = gameState.serialise();
    gameState.reset();
    gameState.hydrate(snapshot);

    expect(gameState.serialise()).toEqual(snapshot);
  });

  it('round-trips mutable names, capital, and irreducible history facts', () => {
    const settlement = { ...makeSettlement(1_100_000), name: 'New Elysium' };
    const base = withSettlement(gameState.colonization(), settlement);
    gameState.setColonizationState({ ...base, mars: { ...base.mars,
      capitalSettlementId: settlement.id, historicalFacts: {
      firstMillion: { settlementId: settlement.id, year: 2050 },
      centennials: { [settlement.id]: 2133 }, firstSurfaceDescent: null,
      formerCapitalSettlementIds: ['old-capital'], capitalOvertaking: {
        capitalSettlementId: settlement.id, overtakingSettlementId: 'arcadia', year: 2100,
      },
    } } });
    const snapshot = gameState.serialise();
    gameState.reset();
    gameState.hydrate(snapshot);
    expect(gameState.colonization().mars.settlements[settlement.id].name).toBe('New Elysium');
    expect(gameState.colonization().mars.capitalSettlementId).toBe(settlement.id);
    expect(gameState.colonization().mars.historicalFacts).toEqual(
      snapshot.colonization.mars.historicalFacts);
    expect('identityTags' in snapshot.colonization.mars.settlements[settlement.id]).toBe(false);
  });

  it('round-trips cloud settlement operating state without pending projects', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    const state = gameState.colonization();
    const settlement: RegionalOrCloudSettlementRecord = {
      kind: 'cloud', id: 'venus-cloud-1', name: 'Asteria', planetId: 'venus', population: 10_000,
      progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
      siteId: 'venus-cloud-site-north', primaryFocus: 'city', foundedYear: 2033,
    };
    gameState.setColonizationState({ ...state, venus: { ...state.venus,
      settlements: { [settlement.id]: settlement },
      capitalSettlementId: settlement.id,
      cloudSettlementOperatingStates: { [settlement.id]: 'natural_buoyancy' },
      cloudSettlementProjects: {} } });
    const snapshot = gameState.serialise();
    expect(snapshot.colonization.venus.cloudSettlementOperatingStates[settlement.id])
      .toBe('natural_buoyancy');
    expect(snapshot.colonization.venus.cloudSettlementProjects).toEqual({});
    expect(JSON.stringify(snapshot)).not.toMatch(/(?:cloud|sky)[ _-]?cit(?:y|ies)/i);
    gameState.reset();
    gameState.hydrate(snapshot);
    expect(gameState.serialise()).toEqual(snapshot);
  });

  it('round-trips export state and 25x speed without serializing timeline identity', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    const snapshot = gameState.serialise();
    snapshot.gameSpeed = 25;
    snapshot.europaImpactMission = { moonId: 'europa', status: 'in_transit',
      destinationPlanetId: 'venus', departureYear: 2033, arrivalYear: 2043 };
    snapshot.jovianExportNetworks = {
      ...snapshot.jovianExportNetworks,
      ganymede: { source: 'ganymede', destination: 'mars', activationYear: 2033,
        extractionRate: 2, deliveredWater: 6, deliveryProgress: 0.5 },
      callisto: { source: 'callisto', destination: 'venus', activationYear: 2033,
        extractionRate: 1, deliveredWater: 2, deliveryProgress: 0.25 },
    };
    snapshot.venusNitrogenExportActivationYear = 2033;
    const revision = gameState.timelineRevision();
    gameState.hydrate(snapshot);
    expect(gameState.serialise()).toEqual(snapshot);
    expect(gameState.timelineRevision()).toBeGreaterThan(revision);
    expect('timelineRevision' in snapshot).toBe(false);
    expect('timelineOriginYear' in snapshot).toBe(false);
    expect('jovianMoonMissions' in snapshot).toBe(false);
  });

  it('round-trips the shared pool and advances annual grants without replaying the opening grant', () => {
    const current = gameState.colonization();
    gameState.setColonizationState({ ...current,
      mars: { ...current.mars, isUnlocked: true },
      earthSettlerPool: { availableSettlers: 30_000, allocations: [],
        firstUnlockYear: 2033, lastGrantYear: 2042 } });
    const snapshot = gameState.serialise();
    gameState.reset();
    gameState.hydrate(snapshot);
    expect(gameState.colonization().earthSettlerPool).toEqual(snapshot.colonization.earthSettlerPool);
    expect(grantAnnualEarthSettlers(gameState.colonization().earthSettlerPool, 2043,
      shared.settlerPool)).toMatchObject({ availableSettlers: 33_000, lastGrantYear: 2043 });
  });

  it('round-trips last processed-year Mercury actuals in the exact colonization save state', () => {
    const current = gameState.colonization();
    gameState.setColonizationState({ ...current, annualResourceLedger: {
      year: 2040,
      miningProduction: { commonOre: 15, rareMetals: 2, polarVolatiles: 0 },
      miningProductionRemainder: { commonOre: 0.25, rareMetals: 0, polarVolatiles: 0.75 },
      colonyImports: { commonOre: 1, rareMetals: 0, polarVolatiles: 1 },
      colonyImportPaymentsByPlanet: {
        mars: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
        venus: { commonOre: 0, rareMetals: 0, polarVolatiles: 1 },
      },
      colonyImportedTonnesByPlanet: {
        mars: { food: 10, minerals: 4, components: 1 },
        venus: { food: 5, minerals: 2, components: 1 },
      },
      colonyUnmetTonnesByPlanet: {
        mars: { food: 0, minerals: 1, components: 0 },
        venus: { food: 2, minerals: 0, components: 0 },
      },
      settlerTransport: { commonOre: 0, rareMetals: 1, polarVolatiles: 0 },
      dysonMaterials: { commonOre: 2, rareMetals: 0, polarVolatiles: 0 },
      dysonMaterialsProcessed: true,
      oneTimePurchases: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    } });
    const snapshot = gameState.serialise();

    gameState.reset();
    gameState.hydrate(snapshot);

    expect(gameState.colonization().annualResourceLedger).toEqual(snapshot.colonization.annualResourceLedger);
  });

  it('records root-owned annual flows once and rolls the actuals baseline to a new year', () => {
    gameState.beginAnnualMercuryAccounting(2040);
    gameState.recordAnnualMercuryMining(2040, { commonOre: 12, rareMetals: 0, polarVolatiles: 0 },
      { commonOre: 0.5, rareMetals: 0, polarVolatiles: 0 });
    gameState.recordAnnualMercurySink(2040, 'oneTimePurchases',
      { commonOre: 2, rareMetals: 0, polarVolatiles: 0 });
    expect(gameState.colonization().annualResourceLedger).toMatchObject({
      year: 2040,
      miningProduction: { commonOre: 12 },
      miningProductionRemainder: { commonOre: 0.5, rareMetals: 0, polarVolatiles: 0 },
      oneTimePurchases: { commonOre: 2 },
    });

    gameState.beginAnnualMercuryAccounting(2041);
    expect(gameState.colonization().annualResourceLedger).toMatchObject({
      year: 2041,
      miningProduction: { commonOre: 0 },
      miningProductionRemainder: { commonOre: 0.5, rareMetals: 0, polarVolatiles: 0 },
      oneTimePurchases: { commonOre: 0 },
    });
  });
});

function withSettlement(state: ColonizationState, settlement: RegionalOrCloudSettlementRecord): ColonizationState {
  return { ...state, mars: { ...state.mars, settlements: { [settlement.id]: settlement } } };
}

function makeSettlement(population: number): RegionalOrCloudSettlementRecord {
  return { kind: 'ordinary', id: 'mars_elysium_city', name: 'Elysium', planetId: 'mars',
    regionId: 'mars_elysium', environment: 'surface', primaryFocus: 'agriculture',
    foundedYear: 2033, population, secondaryFocus: null,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
}
