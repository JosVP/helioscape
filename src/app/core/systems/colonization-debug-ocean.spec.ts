import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import marsGeography from '../../../../public/data/ai/colonization/poc-geography/mars.json';
import shared from '../../../../public/data/colonization/shared.json';
import { marsColonization, preparedColonizationContracts } from '@app/core/testing/colonization-test-data';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationDebugControlsService } from './colonization-debug-controls.service';
import { ColonizationDebugService } from './colonization-debug.service';
import { ColonizationService } from './colonization.service';
import { SettlementIdentityService } from './settlement-identity.service';
import { SimulationCommandBoundaryService } from './simulation-command-boundary.service';
import { populationRegionSize } from './colonization/colonization-population-test-fixtures';

describe('ocean-aware colonization debugging', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('uses current underwater traits for inspection, growth and the next-tier command', () => {
    const settlement = {
      kind: 'ordinary', id: 'elysium', name: 'Elysium', planetId: 'mars', regionId: 'mars_elysium',
      environment: 'surface', primaryFocus: 'agriculture', foundedYear: 2033, population: 5,
      secondaryFocus: null, progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
    };
    const geography = {
      ...marsGeography,
      oceanHeightBands: { ...marsGeography.oceanHeightBands, mars_elysium: 4 },
      oceanTraitAlternatives: { ...marsGeography.oceanTraitAlternatives, overrides: [{
        regionId: 'mars_elysium', phaseId: 'mars_phase_1_warming',
        dry: { fertilityStars: 1, habitabilityStars: 1 },
        submerged: { fertilityStars: 2, habitabilityStars: 5 },
      }] },
    };
    const planets = signal({ mars: { waterCoveragePercent: 0 } });
    const terraforming = { currentPhaseId: 'mars_phase_1_warming', activeChoiceIds: [],
      venusOpeningDecision: null, controlledWater: null };
    const state = {
      mars: { planetId: 'mars', settlements: { elysium: settlement }, lastProjectionPhaseId: null,
        completedTransitionIds: [], venusTransitions: {}, historicalFacts: {} },
      earthSettlerPool: { lastGrantYear: null },
    };
    const setPopulation = vi.fn(() => true);
    const gameState = {
      completedTechs: () => [],
      colonization: () => state, terraforming: () => ({ mars: terraforming }),
      planets, europaState: () => ({ impacted: false }), setColonizationSettlementPopulation: setPopulation,
    };
    const data = {
      getColonizationPlanet: () => marsColonization, getColonizationPocGeography: () => geography,
      getColonizationShared: () => shared, getColonizationMockRegionSize: (_planet: string, region: string) =>
        populationRegionSize(1, 'mars', region),
      getColonizationPopulationTuning: () => preparedColonizationContracts.population,
      getColonizationEconomyTuning: () => preparedColonizationContracts.economy,
      getColonizationNaturalGrowthTuning: () => preparedColonizationContracts.naturalGrowth,
      getColonizationSettlementFocuses: () => preparedColonizationContracts.focuses,
    };
    TestBed.configureTestingModule({ providers: [
      ColonizationDebugService, ColonizationDebugControlsService,
      { provide: GameStateService, useValue: gameState }, { provide: DataService, useValue: data },
      { provide: DebugService, useValue: { debugEnabled: () => true } },
      { provide: ColonizationService, useValue: { getUnlockEvaluation: () => ({}), evaluateFounding: () => null } },
      { provide: SettlementIdentityService, useValue: { tags: () => [], timeline: () => [] } },
      { provide: SimulationCommandBoundaryService, useValue: { synchronize: () => true } },
      { provide: ColonizationUiStateService, useValue: {} },
    ] });
    const inspection = TestBed.inject(ColonizationDebugService);
    const dry = inspection.inspect('mars')?.regions.find(region => region.regionId === 'mars_elysium');
    planets.set({ mars: { waterCoveragePercent: 50 } });
    const submerged = inspection.inspect('mars')?.regions.find(region => region.regionId === 'mars_elysium');
    expect(dry?.annualGrowthRate).not.toEqual(submerged?.annualGrowthRate);
    expect(dry?.nextPopulationThreshold).not.toEqual(submerged?.nextPopulationThreshold);
    if (!submerged?.nextPopulationThreshold) throw new Error('Expected an underwater next-tier threshold');
    expect(TestBed.inject(ColonizationDebugControlsService).crossNextThreshold('mars', settlement.id)).toBe(true);
    expect(setPopulation).toHaveBeenCalledWith('mars', settlement.id, submerged.nextPopulationThreshold);
  });
});
