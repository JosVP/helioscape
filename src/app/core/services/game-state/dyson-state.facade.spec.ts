import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { marsColonization, preparedColonizationContracts, venusColonization } from '@app/core/testing/colonization-test-data';
import type { ColonizationPlanetDefinition, PlanetTerraformingState } from '@app/core/models';
import { DataService } from '../data.service';
import { GameStateService } from '../game-state.service';
import {
  DYSON_ENERGY_PER_PANEL, TOTAL_PANELS_FOR_FULL_COVERAGE, VENUS_SHADE_PANELS_REQUIRED,
} from '../../systems/dyson.config';

const definitions = [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[];

function venusShadeState(): PlanetTerraformingState {
  return {
    planetId: 'venus',
    currentPhaseId: 'venus_phase_1_cooling',
    phaseStartYear: 2033,
    effectivePhaseDuration: 100,
    activeChoiceIds: ['venus_p1_dyson_redeploy'],
    activeBoostIds: [],
    activeAlwaysAvailableIds: [],
    venusOpeningDecision: 'wild',
    sliderValues: {},
    pendingPhaseEvent: null,
    firedPhaseEventIds: [],
    crossPlanetFlagsSet: [],
    completedPhaseIds: [],
    completedPhaseYears: {},
    stateFlags: {},
    dysonShadeInTransit: [],
    asteroidDeliveries: [],
    actionDeliveries: [],
    waterLevelKm3: 0, controlledWater: null,
  };
}

describe('Dyson annual funding state commit', () => {
  let gameState: GameStateService;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        GameStateService,
        { provide: DataService, useValue: {
          getAllPlanets: () => [],
          getAllColonizationPlanets: () => definitions,
          getColonizationShared: () => ({ developmentStages: [] }),
          getColonizationContractDefinitions: () => preparedColonizationContracts,
        } },
      ],
    });
    gameState = TestBed.inject(GameStateService);
    gameState.reset();
  });

  it('debits new panels atomically while preserving reserved Mercury stock', () => {
    const year = gameState.gameYear();
    gameState.beginAnnualMercuryAccounting(year);
    gameState.updateMercuryResources({ commonOre: 1_010, rareMetals: 305, polarVolatiles: 100 });
    gameState.setResourceReservation('commonOre', 4);
    gameState.setResourceReservation('rareMetals', 3);

    const result = gameState.commitDysonAnnualFunding({
      requestedPanelCount: 4_000_000_000_000,
      launchCapacity: 4_000_000_000_000,
      cmeLoss: 0,
    });

    expect(result.payment).toEqual({ commonOre: 6, rareMetals: 2, polarVolatiles: 0 });
    expect(gameState.mercuryResources()).toMatchObject({
      commonOre: 1_004,
      rareMetals: 303,
      polarVolatiles: 100,
    });
    expect(gameState.mercuryAvailableResources()).toMatchObject({
      commonOre: 1_000,
      rareMetals: 300,
      polarVolatiles: 100,
    });
    expect(gameState.dysonPanelCount()).toBe(4_000_000_000_000);
    expect(gameState.dysonPanelsAwaitingLaunch()).toBe(0);
    expect(gameState.colonization().annualResourceLedger?.dysonMaterials)
      .toEqual(result.payment);

    const afterFirstClaim = gameState.serialise();
    expect(() => gameState.commitDysonAnnualFunding({
      requestedPanelCount: 4_000_000_000_000,
      launchCapacity: 4_000_000_000_000,
      cmeLoss: 0,
    }, year)).toThrow(/already processed/);
    gameState.reset();
    gameState.hydrate(afterFirstClaim);
    const hydratedResources = gameState.mercuryResources();
    const hydratedPanels = gameState.dysonPanelCount();
    expect(() => gameState.commitDysonAnnualFunding({
      requestedPanelCount: 4_000_000_000_000,
      launchCapacity: 4_000_000_000_000,
      cmeLoss: 0,
    }, year)).toThrow(/already processed/);
    expect(gameState.mercuryResources()).toEqual(hydratedResources);
    expect(gameState.dysonPanelCount()).toBe(hydratedPanels);
  });

  it('persists editable replenishment targets and enforces the authored minimums', () => {
    const targets = preparedColonizationContracts.dysonFunding.replenishmentTargets;
    expect(gameState.mercuryReplenishmentTargets()).toEqual(targets);
    expect(gameState.setMercuryReplenishmentTarget('commonOre', 1_250)).toBe(true);
    expect(gameState.setMercuryReplenishmentTarget('rareMetals', 299)).toBe(false);
    expect(gameState.setMercuryReplenishmentTarget('polarVolatiles', 100.5)).toBe(false);

    const saved = gameState.serialise();
    gameState.reset();
    expect(gameState.mercuryReplenishmentTargets()).toEqual(targets);
    gameState.hydrate(saved);
    expect(gameState.mercuryReplenishmentTargets()).toEqual({
      ...targets, commonOre: 1_250,
    });
  });

  it('funds the borrowed shade allocation without capping net Dyson coverage', () => {
    const save = gameState.serialise();
    gameState.hydrate({ ...save, terraforming: { venus: venusShadeState() } });
    const year = gameState.gameYear();
    const requestedPanelCount = 4_000_000_000_000;
    const requiredPanelCount = TOTAL_PANELS_FOR_FULL_COVERAGE
      + VENUS_SHADE_PANELS_REQUIRED;
    gameState.setDysonState(requiredPanelCount - requestedPanelCount, 0, 0, 0);
    gameState.updateMercuryResources({ commonOre: 1_006, rareMetals: 302, polarVolatiles: 100 });
    gameState.beginAnnualMercuryAccounting(year);

    const result = gameState.commitDysonAnnualFunding({
      requestedPanelCount, launchCapacity: requestedPanelCount, cmeLoss: 0,
    }, year);

    expect(result.panelCount).toBe(requiredPanelCount);
    expect(result.coveragePercent).toBe(100);
    expect(gameState.dysonCoveragePercent()).toBe(100);
    expect(gameState.dysonEnergyWatts())
      .toBe(TOTAL_PANELS_FOR_FULL_COVERAGE * DYSON_ENERGY_PER_PANEL.basic);
  });
});
