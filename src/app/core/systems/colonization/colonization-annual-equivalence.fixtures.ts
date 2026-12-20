import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { GameStateService } from '../../services/game-state.service';
import { SimulationYearCoordinatorService } from '../simulation-year-coordinator.service';
import { setupTimeline } from '../timeline-reconciliation.spec-fixtures';
import { marsColonization, preparedColonizationContracts, venusColonization }
  from '../../testing/colonization-test-data';
import type { ColonizationPlanetDefinition } from '../../models/colonization.model';
import { populationRegionSize } from './colonization-population-test-fixtures';
import { secondaryHistory } from './colonization-secondary-focus-test-fixtures';
import { getPocGeography, seedOrdinarySettlement, seedSettlement }
  from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';
import marsCultureEvents from '../../../../../public/data/culture-events/colonization-mars.json';
import venusCultureEvents from '../../../../../public/data/culture-events/colonization-venus.json';
import type { CultureEvent } from '../../models/culture-event.model';

export function configureAnnualScenario(reverseServiceInitialization = false): {
  readonly game: GameStateService;
  readonly coordinator: SimulationYearCoordinatorService;
} {
  TestBed.resetTestingModule();
  setupTimeline(false, reverseServiceInitialization, data => {
    vi.spyOn(data, 'getColonizationPopulationTuning')
      .mockReturnValue(preparedColonizationContracts.population);
    vi.spyOn(data, 'getColonizationEconomyTuning')
      .mockReturnValue(preparedColonizationContracts.economy);
    vi.spyOn(data, 'getAllCultureEvents').mockReturnValue(
      [...marsCultureEvents, ...venusCultureEvents] as unknown as CultureEvent[]);
    const definitions = [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[];
    vi.spyOn(data, 'getAllColonizationPlanets').mockReturnValue(definitions);
    vi.spyOn(data, 'getColonizationPlanet').mockImplementation((planetId) => {
      const definition = definitions.find((item) => item.planetId === planetId);
      if (!definition) throw new Error(`Missing colonization definition: ${planetId}`);
      return definition;
    });
    vi.spyOn(data, 'getColonizationPocGeography').mockImplementation(getPocGeography);
    vi.spyOn(data, 'getColonizationMockRegionSize').mockImplementation((planetId, regionId) =>
      populationRegionSize(1, planetId, regionId));
    vi.spyOn(data, 'getTransportUnlockNodeIds').mockReturnValue(['earth_fusion_drives']);
  });
  const game = TestBed.inject(GameStateService);
  game.updateMercuryResources({ commonOre: 10_000, rareMetals: 10_000, polarVolatiles: 10_000 });
  seedOrdinarySettlement('mars', { population: 10_000_000,
    secondaryFocus: secondaryHistory(10_000_000).secondaryFocus });
  seedSettlement('venus', { id: 'annual-cloud', population: 970_000 });
  const coordinator = TestBed.inject(SimulationYearCoordinatorService);
  coordinator.activate();
  TestBed.tick();
  return { game, coordinator };
}

export function launchAnnualSupportArrival(game: GameStateService, settlementId: string): number {
  const year = game.gameYear();
  const state = game.colonization();
  game.setColonizationState({ ...state,
    mars: { ...state.mars, isUnlocked: true, unlockedByPolicyId: 'test',
      unlockedSettlementTypes: ['surface'] },
    earthSettlerPool: { availableSettlers: 10_000, allocations: [],
      firstUnlockYear: year, lastGrantYear: year } });
  game.unlockTech('earth_fusion_drives');
  const target = { kind: 'existing_settlement', planetId: 'mars', settlementId } as const;
  const quote = game.quoteSettlerTransport(target, 10_000);
  if (!quote || !game.reserveSettlerTransport('annual-arrival', target, 10_000, quote) ||
      !game.launchSettlerTransport('annual-arrival', year, 'fusion')) {
    throw new Error('Could not launch funded annual-equivalence settlers');
  }
  return year + 1;
}
