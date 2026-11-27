import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import planetsJson from '../../../../../public/data/planets.json';
import componentsJson from '../../../../../public/data/mercury-components.json';
import destinationsJson from '../../../../../public/data/mercury-destinations.json';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import { marsColonization } from '@app/core/testing/colonization-test-data';
import type { ColonizationPlanetDefinition, ColonizationSharedData, InvestmentPresetId,
  MercuryComponent, PlanetData } from '@app/core/models';
import { AudioService } from '@app/core/services/audio.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from '../mercury-build.service';
import { MercuryPlacementService } from '../mercury-placement.service';
import { VenusCloudSettlementService } from './venus-cloud-settlement.service';
import { getCloudSettlementFabricationYears } from './venus-cloud-settlement-timing';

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
    state.setColonizationState({ ...initial, venus: { ...initial.venus, isUnlocked: true,
      unlockedSettlementTypes: ['cloud'], availableSettlers: 100_000 } });
    state.updateMercuryResources({ commonOre: 100_000, rareMetals: 100_000, polarVolatiles: 100_000 });
    TestBed.inject(MercuryBuildService);
    TestBed.flushEffects(); // Run the initial year effect before any work is queued.
  });

  it.each([
    { presetId: 'basic', fabrication: [3, 3, 4], duration: 11 },
    { presetId: 'standard', fabrication: [2, 2, 3], duration: 8 },
    { presetId: 'accelerated', fabrication: [1, 1, 2], duration: 5 },
  ] as const)('delivers $presetId in $duration years, with unchanged costs and no early city',
    ({ presetId, fabrication, duration }) => {
      const request = { name: 'Morning Star', settlers: 20_000, investmentPresetId: presetId };
      const year = state.gameYear(), resources = state.mercuryResources();
      const expectedCost = cities.config().componentIds.reduce((cost, id) => {
        const component = components.find((item) => item.id === id);
        if (!component) throw new Error('Missing component');
        return { commonOre: cost.commonOre + component.cost.commonOre,
          rareMetals: cost.rareMetals + component.cost.rareMetals,
          polarVolatiles: cost.polarVolatiles + component.cost.polarVolatiles };
      }, preset(presetId).mercuryCost);
      expect(cities.evaluateStart(request)).toMatchObject({ isValid: true, totalCost: expectedCost,
        estimatedCompletionYear: year + duration });
      expect(cities.start(request)).toBe(true);
      expect(state.mercuryBuildQueue().map((entry) => entry.totalYears)).toEqual(fabrication);
      for (const resource of ['commonOre', 'rareMetals', 'polarVolatiles'] as const) {
        expect(state.mercuryResources()[resource]).toBe(resources[resource] - expectedCost[resource]);
      }
      expect(state.colonization().venus.availableSettlers).toBe(80_000);
      const projectId = project();
      for (let elapsed = 0; elapsed < duration; elapsed += 1) {
        expect(cities.settlements()).toHaveLength(0);
        expect(cities.projectCompletionYear(projectId)).toBe(year + duration);
        if (elapsed === duration - 1) {
          expect(state.mercuryBuildQueue()).toHaveLength(0);
          expect(state.mercuryComponentDeliveries()).toHaveLength(1);
        }
        tick();
      }
      expect(cities.settlements()).toHaveLength(1);
      expect(cities.settlements()[0]).toMatchObject({ id: projectId, foundedYear: year + duration,
        population: 20_000, investedMercuryResources: expectedCost });
      expect(state.mercuryComponentDeliveries()).toHaveLength(0);
      expect(cities.projects()).toHaveLength(0);
      expect(cities.projectCompletionYear(projectId)).toBeNull();
    });

  it('counts prior fabrication but ignores unrelated deliveries and work behind the project', () => {
    const year = state.gameYear();
    state.enqueueMercuryComponent({ componentId: 'miner', targetPlanet: 'mercury',
      totalYears: 8, progressYears: 5 });
    state.addMercuryComponentDelivery({ id: 'other-flight', componentId: 'cloud_settlement_frame',
      targetPlanet: 'venus', projectId: 'other-project', launchedYear: year, arrivalYear: year + 100 });
    const request = { name: 'Queued city', settlers: 10_000, investmentPresetId: 'accelerated' as const };
    expect(cities.evaluateStart(request).estimatedCompletionYear).toBe(year + 8);
    expect(cities.start(request)).toBe(true);
    const projectId = project();
    state.enqueueMercuryComponent({ componentId: 'miner', targetPlanet: 'mercury',
      totalYears: 50, progressYears: 0 });
    for (let elapsed = 0; elapsed < 8; elapsed += 1) {
      expect(cities.projectCompletionYear(projectId)).toBe(year + 8);
      expect(cities.settlements()).toHaveLength(0);
      tick();
    }
    expect(cities.settlements()[0]?.foundedYear).toBe(year + 8);
    expect(state.mercuryBuildQueue()).toHaveLength(1);
    expect(state.mercuryComponentDeliveries().map((item) => item.id)).toEqual(['other-flight']);
    expect(cities.projectCompletionYear('missing')).toBeNull();
  });

  it('uses the latest matching persisted arrival even when it outlasts queued fabrication', () => {
    const year = state.gameYear();
    expect(cities.start({ name: 'Delayed city', settlers: 10_000,
      investmentPresetId: 'standard' })).toBe(true);
    const projectId = project();
    for (const [index, delay] of [10, 12].entries()) {
      const entry = state.shiftMercuryBuildQueue();
      if (!entry) throw new Error('Expected fabricated entry');
      state.addMercuryComponentDelivery({ id: `delayed-${index}`, componentId: entry.componentId,
        targetPlanet: 'venus', projectId, launchedYear: year, arrivalYear: year + delay });
    }
    for (let elapsed = 0; elapsed < 12; elapsed += 1) {
      expect(cities.projectCompletionYear(projectId)).toBe(year + 12);
      expect(cities.settlements()).toHaveLength(0);
      tick();
    }
    expect(cities.settlements()[0]?.foundedYear).toBe(year + 12);
    expect(cities.projectCompletionYear(projectId)).toBeNull();
  });

  function tick(): void {
    state.advanceYear();
    TestBed.flushEffects();
  }

  function project(): string {
    const id = cities.projects()[0]?.id;
    if (!id) throw new Error('Expected cloud-settlement project');
    return id;
  }
});

function preset(id: InvestmentPresetId) {
  const result = tuning.investmentPresets.find((item) => item.id === id);
  if (!result) throw new Error('Missing preset');
  return result;
}