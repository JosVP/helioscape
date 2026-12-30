import { TestBed } from '@angular/core/testing';
import type { TerraformingChoiceDefinition } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { isCurrentSerializedGameState } from '@app/core/services/save-schema';
import { currentSaveFixture } from '@app/core/services/save.spec-fixtures';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeTerraformingState } from '../terraforming.service.spec-helpers';
import { TerraformingJovianExportService } from './terraforming-jovian-export.service';
import { TerraformingLookupService } from './terraforming-lookup.service';
import { TerraformingProgressionService } from './terraforming-progression.service';
import { TerraformingTransitService } from './terraforming-transit.service';
import marsGeography from '../../../../../public/data/ai/colonization/poc-geography/mars.json';
import type { OrdinarySettlementRecord } from '@app/core/models/colonization-settlement.model';
import { marsColonization, venusColonization, preparedColonizationContracts } from '@app/core/testing/colonization-test-data';
import { getExportBlocker } from './terraforming-export-eligibility';

describe('shared water delivery', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('preserves paid asteroid capacity while moon water arrives and survives save/load', () => {
    const config = { transitYears: 20, mineralCostPerUnit: 10, waterTargetKm3: 1000,
      waterCapKm3: 2700, boostSteps: [5], controlledCoverageCap: { min: 48, max: 52 } };
    const choice: TerraformingChoiceDefinition = {
      id: 'europa_export', name: 'Europa', description: '', cost: {}, durationModifier: 1,
      isIrreversible: false, jovianExportConfig: { source: 'europa', destination: 'mars',
        extractionRate: 40, requiredWaterTarget: 1000, safetyRating: 2, outputRating: 5 },
    };
    const advancePhase = vi.fn();
    TestBed.configureTestingModule({ providers: [
      { provide: DataService, useValue: { getTerraformingPlanet: () => ({ phases: [{
        choices: [choice, { id: 'asteroid-water', asteroidWaterConfig: config }],
      }] }) } },
      { provide: TerraformingLookupService, useValue: {
        getAsteroidWaterConfig: () => config,
        getPhaseData: () => ({ choices: [{ asteroidWaterConfig: config }] }),
        isPhaseActive: () => true,
      } },
      { provide: TerraformingProgressionService, useValue: { advancePhase } },
    ] });
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const state = TestBed.inject(GameStateService);
    const save = currentSaveFixture(2040);
    save.mercuryResources = { commonOre: 0, rareMetals: 10_000, polarVolatiles: 0 };
    save.planets['mars'] = { ...save.planets['mars'], waterCoveragePercent: 10 };
    save.terraforming['mars'] = makeTerraformingState();
    state.hydrate(save);
    const transit = TestBed.inject(TerraformingTransitService);
    transit.orderAsteroidWater('mars', 600);
    expect(state.mercuryResources().rareMetals).toBe(4000);
    state.activateJovianExportNetwork('europa', 'mars', 2040, 40);
    TestBed.inject(TerraformingJovianExportService).processYear(2050);
    expect(state.terraforming()['mars'].waterLevelKm3).toBe(400);
    expect(state.planets()['mars'].waterCoveragePercent).toBe(26);
    const saved = JSON.parse(JSON.stringify(state.serialise()));
    expect(isCurrentSerializedGameState(saved)).toBe(true);
    state.hydrate(saved);
    transit.processInTransitOrders('mars', 2060);
    expect(state.terraforming()['mars'].waterLevelKm3).toBe(1000);
    expect(state.terraforming()['mars'].asteroidDeliveries).toEqual([]);
    expect(state.planets()['mars'].waterCoveragePercent).toBe(50);
    expect(state.mercuryResources().rareMetals).toBe(4000);
    expect(advancePhase).toHaveBeenCalledExactlyOnceWith('mars', 2060);
  });

  it('only samples caps above natural coverage and rejects orders when no higher cap remains', () => {
    const config = { transitYears: 20, mineralCostPerUnit: 10, waterTargetKm3: 1000,
      waterCapKm3: 2700, boostSteps: [5], controlledCoverageCap: { min: 48, max: 52 } };
    TestBed.configureTestingModule({ providers: [
      { provide: DataService, useValue: { getTerraformingPlanet: () => ({ phases: [{
        choices: [{ id: 'asteroid-water', asteroidWaterConfig: config }],
      }] }) } },
      { provide: TerraformingLookupService, useValue: { getAsteroidWaterConfig: () => config } },
    ] });
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const state = TestBed.inject(GameStateService);
    const save = currentSaveFixture(2040);
    save.mercuryResources = { commonOre: 0, rareMetals: 10_000, polarVolatiles: 0 };
    save.terraforming['mars'] = makeTerraformingState();
    save.planets['mars'] = { ...save.planets['mars'], waterCoveragePercent: 50.2 };
    state.hydrate(save);
    const transit = TestBed.inject(TerraformingTransitService);
    transit.orderAsteroidWater('mars', 5);
    expect(state.terraforming()['mars'].controlledWater?.capPercent).toBe(51);
    expect(state.mercuryResources().rareMetals).toBe(9950);

    state.hydrate({ ...save, planets: { ...save.planets,
      mars: { ...save.planets['mars'], waterCoveragePercent: 52 } } });
    expect(transit.asteroidWaterRemainingCapacity('mars')).toBe(0);
    transit.orderAsteroidWater('mars', 5);
    expect(state.terraforming()['mars'].controlledWater).toBeNull();
    expect(state.mercuryResources().rareMetals).toBe(10_000);
  });

  it('holds paid asteroid water after loading an unsafe site, then delivers it when safe', () => {
    const config = { transitYears: 20, mineralCostPerUnit: 10, waterTargetKm3: 1000,
      waterCapKm3: 2700, boostSteps: [5], controlledCoverageCap: { min: 48, max: 52 } };
    TestBed.configureTestingModule({ providers: [
      { provide: DataService, useValue: {
        getTerraformingPlanet: () => ({ phases: [{
          choices: [{ id: 'asteroid-water', asteroidWaterConfig: config }],
        }] }),
        getColonizationPocGeography: () => marsGeography,
        getAllColonizationPlanets: () => [marsColonization, venusColonization],
        getColonizationContractDefinitions: () => preparedColonizationContracts,
      } },
      { provide: TerraformingLookupService, useValue: {
        getAsteroidWaterConfig: () => config, getPhaseData: () => ({ choices: [] }), isPhaseActive: () => true,
      } },
      { provide: TerraformingProgressionService, useValue: { advancePhase: vi.fn() } },
    ] });
    vi.spyOn(Math, 'random').mockReturnValue(0.999);
    const state = TestBed.inject(GameStateService);
    const save = currentSaveFixture(2040);
    save.mercuryResources = { commonOre: 0, rareMetals: 10_000, polarVolatiles: 0 };
    save.planets['mars'] = { ...save.planets['mars'], waterCoveragePercent: 10 };
    save.terraforming['mars'] = makeTerraformingState();
    state.hydrate(save);
    const transit = TestBed.inject(TerraformingTransitService);
    transit.orderAsteroidWater('mars', 600);
    expect(state.terraforming()['mars'].controlledWater?.capPercent).toBe(52);
    const settlement: OrdinarySettlementRecord = {
      kind: 'ordinary', id: 'existing', name: 'Existing', planetId: 'mars', regionId: 'mars_hellas',
      environment: 'surface', population: 100, primaryFocus: 'city', foundedYear: 2040,
      secondaryFocus: null, progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
    };
    const queued = state.serialise();
    queued.colonization = { ...queued.colonization, mars: { ...queued.colonization.mars,
      settlements: { existing: settlement } } };
    state.hydrate(queued);
    const choice: TerraformingChoiceDefinition = {
      id: 'europa_export', name: 'Europa', description: '', cost: {}, durationModifier: 1,
      isIrreversible: false, jovianExportConfig: { source: 'europa', destination: 'mars',
        extractionRate: 40, requiredWaterTarget: 1000, safetyRating: 2, outputRating: 5 },
    };
    expect(getExportBlocker(state, 'mars', choice, config, TestBed.inject(DataService))).toContain('could flood');
    expect(state.activateJovianExportNetwork('europa', 'mars', 2040, 40)).toBe(false);
    expect(state.deliverControlledWater('mars', 10)).toBe(false);
    transit.orderAsteroidWater('mars', 5);
    transit.processInTransitOrders('mars', 2060);
    expect(state.terraforming()['mars'].waterLevelKm3).toBe(0);
    expect(state.terraforming()['mars'].asteroidDeliveries).toHaveLength(1);
    expect(state.mercuryResources().rareMetals).toBe(4000);
    const loaded = state.serialise();
    loaded.colonization = { ...loaded.colonization, mars: { ...loaded.colonization.mars, settlements: {} } };
    state.hydrate(loaded);
    transit.processInTransitOrders('mars', 2060);
    expect(state.terraforming()['mars'].waterLevelKm3).toBe(600);
    expect(state.terraforming()['mars'].asteroidDeliveries).toHaveLength(0);
    expect(state.mercuryResources().rareMetals).toBe(4000);
  });
});
