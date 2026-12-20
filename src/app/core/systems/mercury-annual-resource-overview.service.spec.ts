import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { marsColonization, preparedColonizationContracts, venusColonization } from '../testing/colonization-test-data';
import type { ColonizationPlanetDefinition } from '../models';
import { DataService } from '../services/data.service';
import { GameStateService } from '../services/game-state.service';
import { MercuryAnnualResourceOverviewService } from './mercury-annual-resource-overview.service';
import { createTerminatorCityTestRecord } from '../testing/colonization-state-test-fixtures';
import { createTerminatorPropulsionOrder } from './colonization/terminator-propulsion.reducer';

const definitions = [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[];

describe('MercuryAnnualResourceOverviewService', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        GameStateService,
        { provide: DataService, useValue: {
          getAllPlanets: () => [],
          getAllColonizationPlanets: () => definitions,
          getColonizationPlanet: (planetId: string) =>
            definitions.find((definition) => definition.planetId === planetId),
          getColonizationShared: () => ({ developmentStages: [] }),
          getColonizationContractDefinitions: () => preparedColonizationContracts,
          getColonizationMockRegionSize: () => undefined,
          getMercuryBuilding: () => undefined,
          getMercuryMapData: () => undefined,
          getTerraformingPlanet: () => ({ phases: [] }),
          getTransportUnlockNodeIds: () => [],
          getAllMercuryUpgrades: () => [],
        } },
      ],
    });
  });

  it('projects one annual cycle from current stock and shared funding rules', () => {
    const gameState = TestBed.inject(GameStateService);
    gameState.reset();
    gameState.updateMercuryResources({
      commonOre: 100,
      rareMetals: 50,
      polarVolatiles: 10,
    });
    const service = TestBed.inject(MercuryAnnualResourceOverviewService);
    const result = service.result();

    expect(result.status).toBe('ready');
    if (result.status !== 'ready') return;
    expect(result.overview.year).toBe(gameState.gameYear() + 1);
    expect(result.overview.resources.commonOre).toEqual({
      stock: 100,
      projectedProduction: 0,
      propulsionRepairs: 0,
      colonyImports: 0,
      dysonMaterials: 0,
      projectedNet: 0,
    });

  });

  it('reserves projected mining for outstanding propulsion debt before other spending', () => {
    const game = TestBed.inject(GameStateService);
    game.reset();
    const route = preparedColonizationContracts.terminator?.definition.routeId;
    if (!route) throw new Error('Missing Terminator route');
    const initialCity = createTerminatorCityTestRecord({ routeId: route });
    const city = createTerminatorPropulsionOrder(initialCity, 'repair', 'repair',
      { commonOre: 100, rareMetals: 40, polarVolatiles: 10 },
      { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, game.gameYear()).city;
    const state = game.colonization();
    game.setColonizationState({ ...state, venus: { ...state.venus,
      terminatorCities: { [city.id]: city } } });
    vi.spyOn(game, 'mercuryResourceRates').mockReturnValue(
      { commonOre: 50, rareMetals: 50, polarVolatiles: 5 });
    const result = TestBed.inject(MercuryAnnualResourceOverviewService).result();
    expect(result).toMatchObject({ status: 'ready' });
    if (result.status !== 'ready') return;
    expect(result.overview.resources.commonOre).toMatchObject({
      projectedProduction: 50, propulsionRepairs: 50, projectedNet: 0,
    });
    expect(result.overview.resources.rareMetals).toMatchObject({
      projectedProduction: 50, propulsionRepairs: 40, projectedNet: 10,
    });
  });
});
