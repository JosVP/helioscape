import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { GameStateService } from '../services/game-state.service';
import { ColonizationService } from './colonization.service';
import { createOrdinarySettlementTestRecord } from '../testing/colonization-state-test-fixtures';
import { configureColonizationTest, tuning } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';
import { advanceEarthSettlerTransits } from './colonization/earth-settler-transit';
import { nextChemicalDeparture } from './colonization/earth-settler-transit-schedule';

const target = { kind: 'existing_settlement', planetId: 'mars', settlementId: 'city' } as const;

function setup(): GameStateService {
  configureColonizationTest('mars');
  const game = TestBed.inject(GameStateService);
  const state = game.colonization();
  const city = createOrdinarySettlementTestRecord('mars', { id: 'city' });
  game.setColonizationState({ ...state, mars: { ...state.mars, settlements: { city } },
    earthSettlerPool: { availableSettlers: 60_000, allocations: [],
      firstUnlockYear: 2033, lastGrantYear: 2033 } });
  return game;
}

describe('funded live settler transport', () => {
  it('reserves, edits and cancels atomically without debiting or losing settlers', () => {
    const game = setup();
    const quote = game.quoteSettlerTransport(target, 20_000);
    if (!quote) throw new Error('Expected transport quote');
    const stock = game.mercuryResources();
    expect(game.reserveSettlerTransport('a', target, 20_000, quote)).toBe(true);
    expect(game.mercuryResources()).toEqual(stock);
    expect(game.mercuryAvailableResources().commonOre).toBe(stock.commonOre - quote.commonOre);
    expect(game.colonization().earthSettlerPool.availableSettlers).toBe(40_000);
    expect(game.reserveSettlerTransport('a', target, 30_000, quote)).toBe(false);
    expect(game.colonization().earthSettlerPool.availableSettlers).toBe(40_000);
    const revised = game.quoteSettlerTransport(target, 30_000);
    if (!revised) throw new Error('Expected revised quote');
    expect(game.reserveSettlerTransport('a', target, 30_000, revised)).toBe(true);
    expect(game.cancelSettlerTransport('a')).toBe(true);
    expect(game.cancelSettlerTransport('a')).toBe(false);
    expect(game.colonization().earthSettlerPool.availableSettlers).toBe(60_000);
    expect(game.mercuryResources()).toEqual(stock);
  });

  it('moves an allocation to a different ordinary target in one funded edit', () => {
    const game = setup();
    const state = game.colonization();
    const secondCity = createOrdinarySettlementTestRecord('mars', { id: 'second-city' });
    game.setColonizationState({ ...state, mars: { ...state.mars,
      settlements: { ...state.mars.settlements, [secondCity.id]: secondCity } } });
    const firstQuote = game.quoteSettlerTransport(target, 10_000);
    if (!firstQuote) throw new Error('Expected first transport quote');
    expect(game.reserveSettlerTransport('edit', target, 10_000, firstQuote)).toBe(true);

    const newTarget = { ...target, settlementId: secondCity.id };
    const nextQuote = game.quoteSettlerTransport(newTarget, 20_000);
    if (!nextQuote) throw new Error('Expected revised target quote');
    expect(game.reserveSettlerTransport('edit', newTarget, 20_000, nextQuote)).toBe(true);

    const pool = game.colonization().earthSettlerPool;
    expect(pool.allocations).toHaveLength(1);
    expect(pool.allocations[0]).toMatchObject({ id: 'edit', target: newTarget, settlers: 20_000 });
    expect(pool.availableSettlers).toBe(40_000);
  });

  it('launches fusion only explicitly and delivers paid residents once at their actual date', () => {
    const game = setup();
    game.unlockTech('earth_fusion_drives');
    const quote = game.quoteSettlerTransport(target, 10_000);
    if (!quote) throw new Error('Expected transport quote');
    expect(game.reserveSettlerTransport('a', target, 10_000, quote)).toBe(true);
    expect(game.colonization().mars.earthSettlerTransits).toHaveLength(0);
    const year = game.gameYear();
    expect(game.launchSettlerTransport('a', year, 'fusion')).toBe(true);
    expect(game.launchSettlerTransport('a', year, 'fusion')).toBe(false);
    expect(game.colonization().annualResourceLedger?.settlerTransport)
      .toEqual(game.colonization().mars.earthSettlerTransits[0].paidCost);
    const state = game.colonization();
    expect(state.mars.earthSettlerTransits[0].arrivalYear).toBe(year + 1);
    const early = advanceEarthSettlerTransits(state.mars, state.earthSettlerPool, year, tuning, null);
    expect(early.state.settlements['city'].population).toBe(120_000);
    const arrival = advanceEarthSettlerTransits(state.mars, state.earthSettlerPool, year + 1, tuning, null);
    expect(arrival.state.settlements['city'].population).toBe(130_000);
    expect(arrival.state.fundedSupportCohorts[0]).toMatchObject({
      source: 'settler_arrival', residentCount: 10_000, arrivalYear: year + 1,
    });
    expect(advanceEarthSettlerTransits(arrival.state, state.earthSettlerPool, year + 2, tuning, null)
      .state.settlements['city'].population).toBe(130_000);
  });

  it('launches chemical transport only on the analytical window', () => {
    const game = setup();
    const quote = game.quoteSettlerTransport(target, 10_000);
    if (!quote) throw new Error('Expected transport quote');
    expect(game.reserveSettlerTransport('a', target, 10_000, quote)).toBe(true);
    const year = game.gameYear();
    const departure = nextChemicalDeparture('mars', year, year + 100);
    if (departure === null) throw new Error('Expected window');
    while (game.gameYear() < Math.ceil(departure)) game.advanceYear();
    expect(game.launchSettlerTransport('a', departure - 0.1, 'chemical')).toBe(false);
    expect(game.launchSettlerTransport('a', departure, 'chemical')).toBe(true);
    expect(game.colonization().mars.earthSettlerTransits[0].arrivalYear).toBe(departure + 4);
  });

  it('reserves the founding claim through flight and creates its receipt at arrival', () => {
    const game = setup();
    const state = game.colonization();
    game.setColonizationState({ ...state, mars: { ...state.mars, settlements: {} } });
    game.unlockTech('earth_fusion_drives');
    const founding = { kind: 'ordinary_founding', planetId: 'mars', projectId: 'project',
      settlementId: 'new-city', settlementName: 'New City', regionId: 'mars_elysium',
      environment: 'surface', primaryFocus: 'agriculture', investmentPresetId: 'basic' } as const;
    const quote = game.quoteSettlerTransport(founding, 10_000);
    if (!quote) throw new Error('Expected founding quote');
    expect(game.reserveSettlerTransport('founding', founding, 10_000, quote)).toBe(true);
    expect(game.quoteSettlerTransport({ ...founding, projectId: 'other', settlementId: 'other',
      settlementName: 'Other City' }, 10_000)).toBeNull();
    expect(game.launchSettlerTransport('founding', game.gameYear(), 'fusion')).toBe(true);
    expect(game.quoteSettlerTransport({ ...founding, projectId: 'other', settlementId: 'other',
      settlementName: 'Other City' }, 10_000)).toBeNull();
    const inFlight = game.colonization();
    const result = advanceEarthSettlerTransits(inFlight.mars, inFlight.earthSettlerPool,
      game.gameYear() + 1, tuning, null);
    expect(result.state.settlements['new-city']).toMatchObject({
      population: 10_000, regionId: 'mars_elysium', foundedYear: game.gameYear() + 1,
    });
    expect(result.state.fundedSupportCohorts[0]).toMatchObject({ source: 'founding', residentCount: 10_000 });
  });

  it('starts ordinary founding through the funded target path and creates the settlement on arrival', () => {
    configureColonizationTest('mars');
    const game = TestBed.inject(GameStateService);
    const colonization = TestBed.inject(ColonizationService);
    const request = { planetId: 'mars', settlementId: 'new-city', settlementName: 'New City',
      regionId: 'mars_elysium', environment: 'surface', primaryFocus: 'agriculture',
      settlers: 10_000, investmentPresetId: 'basic' } as const;
    const beforeResources = game.mercuryResources();

    const evaluation = colonization.evaluateFounding(request);
    expect(evaluation.isValid).toBe(true);
    expect(evaluation.durationYears).toBe(0);
    expect(colonization.startFounding(request)).toBe(true);

    const allocation = game.colonization().earthSettlerPool.allocations[0];
    expect(allocation).toMatchObject({ id: 'founding:new-city', settlers: 10_000,
      target: { kind: 'ordinary_founding', projectId: 'founding:new-city',
        settlementId: 'new-city', settlementName: 'New City', regionId: 'mars_elysium' } });
    expect(game.colonization().mars.settlements).not.toHaveProperty('new-city');
    expect(game.mercuryResources()).toEqual(beforeResources);
    expect(game.mercuryAvailableResources().commonOre)
      .toBe(beforeResources.commonOre - allocation.reservedCost.commonOre);

    game.unlockTech('earth_fusion_drives');
    expect(game.launchSettlerTransport(allocation.id, game.gameYear(), 'fusion')).toBe(true);
    const inFlight = game.colonization();
    const arrival = advanceEarthSettlerTransits(inFlight.mars, inFlight.earthSettlerPool,
      game.gameYear() + 1, tuning, null);
    expect(arrival.state.settlements['new-city']).toMatchObject({
      population: 10_000, regionId: 'mars_elysium', foundedYear: game.gameYear() + 1,
    });
    expect(arrival.state.fundedSupportCohorts[0]).toMatchObject({
      source: 'founding', residentCount: 10_000,
    });
  });

  it('rejects ordinary founding without enough settlers or reserved support funding', () => {
    configureColonizationTest('mars');
    const game = TestBed.inject(GameStateService);
    const colonization = TestBed.inject(ColonizationService);
    const request = { planetId: 'mars', settlementId: 'new-city', settlementName: 'New City',
      regionId: 'mars_elysium', environment: 'surface', primaryFocus: 'agriculture',
      settlers: 10_000, investmentPresetId: 'basic' } as const;
    expect(colonization.evaluateFounding({ ...request, settlers: 410_000 }).reason)
      .toBe('insufficient_settlers');

    const stock = game.mercuryResources();
    game.updateMercuryResources({ commonOre: -stock.commonOre, rareMetals: -stock.rareMetals,
      polarVolatiles: -stock.polarVolatiles });
    const before = game.serialise();
    expect(colonization.evaluateFounding(request).reason).toBe('insufficient_mercury_resources');
    expect(colonization.startFounding(request)).toBe(false);
    expect({ ...game.serialise(), saveTimestamp: before.saveTimestamp }).toEqual(before);
  });

  it('protects reserved funds from unrelated stock spending and manual claims', () => {
    const game = setup();
    const quote = game.quoteSettlerTransport(target, 10_000);
    if (!quote) throw new Error('Expected transport quote');
    expect(game.reserveSettlerTransport('a', target, 10_000, quote)).toBe(true);
    const stock = game.mercuryResources();
    game.updateMercuryResources({ commonOre: -stock.commonOre });
    expect(game.mercuryResources()).toEqual(stock);
    game.setResourceReservation('commonOre', stock.commonOre);
    expect(game.resourceReservations().commonOre).toBe(stock.commonOre - quote.commonOre);
  });
});
