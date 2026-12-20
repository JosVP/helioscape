import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import planetsJson from '../../../../../public/data/planets.json';
import componentsJson from '../../../../../public/data/mercury-components.json';
import destinationsJson from '../../../../../public/data/mercury-destinations.json';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import { venusColonization as venusJson, marsColonization, preparedCloudSites,
  preparedColonizationContracts } from '@app/core/testing/colonization-test-data';
import type { ColonizationPlanetDefinition, ColonizationSharedData, EarthSettlerRouteConfig,
  InvestmentPresetId, MercuryComponent, MercuryQueueEntry, PlanetData } from '@app/core/models';
import { AudioService } from '@app/core/services/audio.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SimulationYearCoordinatorService } from '../simulation-year-coordinator.service';
import { MercuryBuildService } from '../mercury-build.service';
import { MercuryPlacementService } from '../mercury-placement.service';
import { VenusCloudSettlementService } from './venus-cloud-settlement.service';
import { getCloudPassengerArrivalEstimate, getCloudSettlementFabricationYears, getRemainingFabricationMonths }
  from './venus-cloud-settlement-timing';

const tuning = sharedJson as unknown as ColonizationSharedData;
const components = componentsJson as unknown as MercuryComponent[];
const definitions = [marsColonization, venusJson] as unknown as ColonizationPlanetDefinition[];

it.each([
  { build: 1, multiplier: 0.1, expected: 1 },
  { build: 3, multiplier: 0.7, expected: 2 },
  { build: 2, multiplier: 1.3, expected: 3 },
])('rounds $build × $multiplier fabrication years to $expected, minimum one',
  ({ build, multiplier, expected }) => {
    expect(getCloudSettlementFabricationYears(build, multiplier)).toBe(expected);
  });

it('projects sequential queue calendar time using current factory speed', () => {
  const entry: MercuryQueueEntry = { id: 'work', componentId: 'odn', targetPlanet: 'mars',
    paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, progressYears: 0, totalYears: 24 };
  expect(getRemainingFabricationMonths([entry], 1.5)).toBe(16 * 12);
  expect(getRemainingFabricationMonths([{ ...entry, id: 'next' }, entry], 1.5)).toBe(32 * 12);
});

it('estimates passenger arrival only after components and a real launch window', () => {
  const route: EarthSettlerRouteConfig = {
    destinationPlanetId: 'venus', chemicalTransitYears: 3, fusionTransitYears: 1,
  };
  expect(getCloudPassengerArrivalEstimate(2100, route, true)).toBe(2101);
  expect(getCloudPassengerArrivalEstimate(2100, route, false)).toBeGreaterThan(2100);
  expect(getCloudPassengerArrivalEstimate(2100, { ...route, fusionTransitYears: 0 }, true)).toBeNull();
});

describe('Venus preset fabrication and Mercury arrival timing', () => {
  let state: GameStateService;
  let cities: VenusCloudSettlementService;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [
      { provide: DataService, useValue: {
        getAllPlanets: () => planetsJson as unknown as PlanetData[],
        getAllColonizationPlanets: () => definitions,
        getColonizationPlanet: (id: string) => definitions.find((item) => item.planetId === id),
        getColonizationShared: () => tuning,
        getColonizationContractDefinitions: () => preparedColonizationContracts,
        getMercuryComponent: (id: string) => components.find((item) => item.id === id),
        getMercuryDestination: (id: string) => destinationsJson.find((item) => item.id === id),
        getAllMercuryUpgrades: () => [],
        getMercuryMapData: () => undefined,
      } },
      { provide: MercuryPlacementService, useValue: {} },
      { provide: AudioService, useValue: { isInitialised: () => false } },
    ] });
    state = TestBed.inject(GameStateService);
    cities = TestBed.inject(VenusCloudSettlementService);
    state.reset();
    const initial = state.colonization();
    state.setColonizationState({ ...initial,
      earthSettlerPool: { ...initial.earthSettlerPool, availableSettlers: 100_000 },
      venus: { ...initial.venus, isUnlocked: true, unlockedSettlementTypes: ['cloud'] } });
    state.updateMercuryResources({ commonOre: 100_000, rareMetals: 100_000, polarVolatiles: 100_000 });
    TestBed.inject(MercuryBuildService);
    TestBed.inject(SimulationYearCoordinatorService).activate();
    TestBed.flushEffects(); // Run the initial year effect before any work is queued.
  });

  it.each(['basic', 'standard', 'accelerated'] as const)(
    'funds $0 cloud projects with separate passenger support',
    (presetId) => {
      const request = cloudRequest(presetId);
      const evaluation = cities.evaluateStart(request);
      expect(evaluation).toMatchObject({
        isValid: true, componentCost: { commonOre: 170, rareMetals: 160, polarVolatiles: 40 },
      });
      expect(evaluation.totalCost.commonOre)
        .toBe(evaluation.componentCost.commonOre + evaluation.passengerSupportCost.commonOre);
      expect(cities.start(request)).toBe(true);
      expect(cities.projects()).toHaveLength(1);
      expect(state.mercuryBuildQueue()).toHaveLength(3);
      expect(state.colonization().earthSettlerPool.allocations).toHaveLength(1);
    },
  );

  it('keeps fabrication timing math available without authorizing a cloud project', () => {
    expect(getCloudSettlementFabricationYears(2, 1.3)).toBe(3);
    expect(cities.projects()).toEqual([]);
    expect(state.mercuryBuildQueue()).toEqual([]);
  });
});

function cloudRequest(presetId: InvestmentPresetId) {
  const site = preparedCloudSites.find((candidate) => candidate.authoringStatus === 'placeholder');
  if (!site) throw new Error('Expected prepared placeholder cloud site');
  return { name: 'Morning Star', siteId: site.definition.id, primaryFocus: 'agriculture' as const,
    settlers: 20_000, investmentPresetId: presetId };
}