import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataService } from '../../services/data.service';
import { GameStateService } from '../../services/game-state.service';
import { buildColonizationAnnualInput } from './colonization-annual-input';
import { configureAnnualScenario, launchAnnualSupportArrival }
  from './colonization-annual-equivalence.fixtures';

describe('funded-arrival support annual equivalence', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('applies a saved support receipt only in its first full active year', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const { game, coordinator } = configureAnnualScenario();
    const settlementId = game.colonization().mars.capitalSettlementId;
    if (!settlementId) throw new Error('Expected annual colony capital');
    const arrivalYear = launchAnnualSupportArrival(game, settlementId);

    game.advanceYear();
    TestBed.tick();
    const saved = game.serialise();
    game.reset();
    game.hydrate(saved);
    TestBed.tick();
    coordinator.synchronize();

    const state = game.colonization();
    expect(state.mars.fundedSupportCohorts).toContainEqual(expect.objectContaining({
      source: 'settler_arrival', arrivalYear, residentCount: 10_000,
    }));
    const nextYear = arrivalYear + 1;
    const data = TestBed.inject(DataService);
    const withReceipt = buildColonizationAnnualInput(state, nextYear, data, game.terraforming(),
      game.mercuryResources(), game.mercuryAvailableResources(), true);
    const withoutReceiptState = { ...state,
      mars: { ...state.mars, fundedSupportCohorts: [] } };
    const withoutReceipt = buildColonizationAnnualInput(withoutReceiptState, nextYear, data,
      game.terraforming(), game.mercuryResources(), game.mercuryAvailableResources(), true);
    if (!withReceipt || !withoutReceipt) throw new Error('Expected next-year annual inputs');
    const supportedPlanet = withReceipt.query.planets.find(item => item.planetId === 'mars');
    const unsupportedPlanet = withoutReceipt.query.planets.find(item => item.planetId === 'mars');
    if (!supportedPlanet || !unsupportedPlanet) throw new Error('Expected Mars annual input');
    expect(unsupportedPlanet.annualConsumption).toEqual({
      food: supportedPlanet.annualConsumption.food + 4_000,
      minerals: supportedPlanet.annualConsumption.minerals + 10_000,
      components: supportedPlanet.annualConsumption.components + 1_000,
    });
  });
});
