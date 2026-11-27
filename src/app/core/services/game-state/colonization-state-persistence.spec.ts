import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import planetsJson from '../../../../../public/data/planets.json';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, ColonizationState, PlanetData,
  SettlementState,
} from '@app/core/models';
import { DataService } from '../data.service';
import { GameStateService } from '../game-state.service';
import { ColonizationUiStateService } from '../colonization-ui-state.service';
import { advancePlanetColonization } from '@app/core/systems/colonization/colonization-simulation';

const definitions = [marsJson, venusJson] as unknown as ColonizationPlanetDefinition[];
const shared = sharedJson as unknown as ColonizationSharedData;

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
      getColonizationShared: () => shared,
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
    gameState.addColonizationSettlers('mars', 50_000);
    gameState.reset();
    expect(gameState.colonization()['mars'].availableSettlers).toBe(0);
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

  it('round-trips the exact current save schema including commitments', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    const settlement = makeSettlement(10_000);
    gameState.setColonizationState(withSettlement(gameState.colonization(), settlement));
    gameState.addColonizationSettlers('mars', 25_000);
    gameState.queueColonizationCommitment({
      id: 'development:mars_elysium_city:established:2033', kind: 'development', planetId: 'mars',
      settlementId: 'mars_elysium_city', targetStage: 'established', settlersCommitted: 20_000,
      investmentPresetId: 'basic', mercuryCost: { commonOre: 300, rareMetals: 50, polarVolatiles: 20 },
      startedYear: 2033, completionYear: 2048,
    });
    const snapshot = gameState.serialise();
    gameState.reset();
    gameState.hydrate(snapshot);
    expect(gameState.serialise()).toEqual(snapshot);
    expect(gameState.colonization()['mars'].commitments).toHaveLength(1);
  });

  it('round-trips mutable names, capital, and irreducible history facts', () => {
    const settlement = { ...makeSettlement(1_100_000), name: 'New Elysium', isCapital: true };
    const base = withSettlement(gameState.colonization(), settlement);
    gameState.setColonizationState({ ...base, mars: { ...base.mars, historicalFacts: {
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
    expect(gameState.colonization().mars.settlements[settlement.id].isCapital).toBe(true);
    expect(gameState.colonization().mars.historicalFacts).toEqual(
      snapshot.colonization.mars.historicalFacts);
    expect('identityTags' in snapshot.colonization.mars.settlements[settlement.id]).toBe(false);
  });

  it('round-trips cloud settlement operating state and pending projects with current names', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    const state = gameState.colonization();
    const settlement: SettlementState = { ...makeSettlement(10_000), id: 'venus-cloud-1',
      name: 'Asteria', planetId: 'venus', regionId: null, type: 'cloud',
      cloudSettlementState: 'natural_buoyancy' };
    gameState.setColonizationState({ ...state, venus: { ...state.venus,
      settlements: { [settlement.id]: settlement }, cloudSettlementProjects: {
        'venus-cloud-pending': { id: 'venus-cloud-pending', name: 'Next Home',
          settlersCommitted: 10_000, investmentPresetId: 'basic', startedYear: 2033,
          investedMercuryResources: { commonOre: 1, rareMetals: 1, polarVolatiles: 1 },
          requiredComponentIds: ['cloud_settlement_frame'], completedComponentIds: [] },
      } } });
    const snapshot = gameState.serialise();
    expect(snapshot.colonization.venus.settlements[settlement.id].cloudSettlementState)
      .toBe('natural_buoyancy');
    expect(snapshot.colonization.venus.cloudSettlementProjects['venus-cloud-pending'].name)
      .toBe('Next Home');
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

  it('continues with exact growth, cadence, and transitions after save/load', () => {
    const settlement = makeSettlement(100_000);
    gameState.setColonizationState({ ...withSettlement(gameState.colonization(), settlement),
      mars: { ...withSettlement(gameState.colonization(), settlement).mars,
        isUnlocked: true, lastProjectionPhaseId: 'mars_phase_1_warming' } });
    const snapshot = gameState.serialise();
    const expected = advancePlanetColonization(snapshot.colonization.mars, 2108,
      definitions[0], shared, 'mars_phase_1_warming');
    gameState.reset();
    gameState.hydrate(snapshot);
    const loaded = advancePlanetColonization(gameState.colonization().mars, 2108,
      definitions[0], shared, 'mars_phase_1_warming');
    expect(loaded).toEqual(expected);
    // The first grant arrives on the authored chemical route; the second waits on Earth.
    expect(loaded.state.availableSettlers).toBe(shared.settlerCadence.settlersPerCadence);
    expect(loaded.state.earthSettlerQueue).toBe(shared.settlerCadence.settlersPerCadence);
    expect(loaded.state.earthSettlerReserve).toBe(0);
    expect(loaded.state.earthSettlerTransits).toEqual([]);
    expect(loaded.state.lastSettlerGrantYear).toBe(2033 + 2 * shared.settlerCadence.cadenceYears);
  });
});

function withSettlement(state: ColonizationState, settlement: SettlementState): ColonizationState {
  return { ...state, mars: { ...state.mars, settlements: { [settlement.id]: settlement } } };
}

function makeSettlement(population: number): SettlementState {
  return { id: 'mars_elysium_city', name: 'Elysium', planetId: 'mars', regionId: 'mars_elysium',
    plannedRegionId: null, type: 'surface', foundedYear: 2033, population,
    growthAnchorPopulation: population, growthAnchorYear: 2033, developmentStage: 'pioneer',
    completedDevelopmentInvestments: 0,
    investedMercuryResources: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    isCapital: true, cloudSettlementState: null, transitionState: null };
}
