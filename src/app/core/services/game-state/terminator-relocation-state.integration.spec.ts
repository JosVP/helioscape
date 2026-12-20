// @vitest-environment jsdom

import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ColonizationState, ResourceStore, TerminatorRelocationAllocation } from '@app/core/models';
import { createCloudSettlementTestRecord, createTerminatorCityTestRecord }
  from '../../testing/colonization-state-test-fixtures';
import { preparedColonizationContracts } from '../../testing/colonization-test-data';
import { configureColonizationTest } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';
import { DataService } from '../data.service';
import { getReservedIncomingResidents } from '../../systems/colonization/colonization-cloud-growth-reservations';
import { buildColonizationAnnualInput } from '../../systems/colonization/colonization-annual-input';
import { settleColonizationAnnualEconomy } from '../../systems/colonization/colonization-annual-economy';
import { applyTerminatorRelocationArrivals } from './terminator-relocation-annual.reducer';
import { GameStateService } from '../game-state.service';

describe('root Terminator relocation transaction and arrivals', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('funds once, reserves destination capacity, and round-trips the active exact-save plan', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    const { game, city, destination, year, allocations } = setup();
    const fullCost = game.quoteVenusTerminatorRelocationAllocation(
      { kind: 'existing_settlement', planetId: 'venus', settlementId: destination.id }, city.population);
    const cost = game.quoteVenusTerminatorRelocation(city.id, allocations);
    if (!fullCost || !cost) throw new Error('Expected a complete relocation quote');
    expect(cost).toEqual(half(fullCost));
    const claim = { id: 'terminator-relocation-order', cityId: city.id, claimedYear: year,
      allocations, expectedCost: cost };
    const resourcesBefore = game.mercuryResources();

    expect(game.startVenusTerminatorRelocation(claim)).toBe(true);
    expect(game.mercuryResources()).toEqual(subtract(resourcesBefore, cost));
    expect(game.colonization().annualResourceLedger?.oneTimePurchases).toEqual(cost);
    expect(game.colonization().annualResourceLedger?.colonyImportPaymentsByPlanet.venus)
      .toEqual({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 });
    expect(game.colonization().venus.fundedSupportCohorts).toEqual([]);
    expect(game.colonization().venus.terminatorCities[city.id]?.population).toBe(city.population);
    expect(game.colonization().venus.terminatorRelocation).toMatchObject({
      id: claim.id, cityId: city.id, sourcePopulation: city.population, startedYear: year,
      paidCost: cost, completedYear: null, allocations,
    });
    expect(getReservedIncomingResidents(game.colonization(), 'venus', destination.id))
      .toBe(city.population);
    expect(game.quoteSettlerTransport(
      { kind: 'existing_settlement', planetId: 'venus', settlementId: city.id }, 1)).toBeNull();

    const saved = game.serialise();
    game.reset();
    game.hydrate(saved);
    expect(game.serialise()).toEqual(saved);
  });

  it('rejects a stale quote and an unaffordable order without partial state changes', () => {
    const { game, city, year, allocations } = setup();
    const cost = game.quoteVenusTerminatorRelocation(city.id, allocations);
    if (!cost) throw new Error('Expected a complete relocation quote');
    const claim = { id: 'stale-relocation-order', cityId: city.id, claimedYear: year,
      allocations, expectedCost: { ...cost, commonOre: cost.commonOre + 1 } };
    const before = snapshot(game);
    expect(game.startVenusTerminatorRelocation(claim)).toBe(false);
    expect(snapshot(game)).toEqual(before);

    const stock = game.mercuryResources();
    game.updateMercuryResources({ commonOre: -stock.commonOre, rareMetals: -stock.rareMetals,
      polarVolatiles: -stock.polarVolatiles });
    const empty = snapshot(game);
    expect(game.startVenusTerminatorRelocation({ ...claim, expectedCost: cost })).toBe(false);
    expect(snapshot(game)).toEqual(empty);

    game.updateMercuryResources(stock);
    const state = game.colonization();
    const ledger = state.annualResourceLedger;
    if (!ledger) throw new Error('Expected annual ledger before relocation');
    game.setColonizationState({ ...state, annualResourceLedger: { ...ledger,
      oneTimePurchases: { ...ledger.oneTimePurchases, commonOre: Number.MAX_SAFE_INTEGER } } });
    const fullLedger = snapshot(game);
    expect(game.startVenusTerminatorRelocation({ ...claim, expectedCost: cost })).toBe(false);
    expect(snapshot(game)).toEqual(fullLedger);
  });

  it('moves whole residents progressively, matches catch-up, and removes city only at completion', () => {
    const { game, city, destination, year, allocations } = setup();
    const cost = game.quoteVenusTerminatorRelocation(city.id, allocations);
    if (!cost) throw new Error('Expected a complete relocation quote');
    expect(game.startVenusTerminatorRelocation({ id: 'arriving-relocation', cityId: city.id,
      claimedYear: year, allocations, expectedCost: cost })).toBe(true);
    const started = game.colonization();

    const yearOne = applyTerminatorRelocationArrivals(started, year + 1);
    if (!yearOne) throw new Error('Expected first relocation arrival');
    expect(yearOne.venus.terminatorCities[city.id]?.population).toBe(400_000);
    expect(yearOne.venus.settlements[destination.id]?.population).toBe(320_000);
    expect(getReservedIncomingResidents(yearOne, 'venus', destination.id)).toBe(400_000);

    const yearTwo = applyTerminatorRelocationArrivals(yearOne, year + 2);
    if (!yearTwo) throw new Error('Expected second relocation arrival');
    expect(yearTwo.venus.terminatorCities[city.id]?.population).toBe(200_000);
    expect(yearTwo.venus.settlements[destination.id]?.population).toBe(520_000);

    const stepped = applyTerminatorRelocationArrivals(yearTwo, year + 3);
    const coalesced = applyTerminatorRelocationArrivals(started, year + 3);
    if (!stepped || !coalesced) throw new Error('Expected final relocation arrival');
    expect(stepped.venus.terminatorCities[city.id]).toBeUndefined();
    expect(stepped.venus.terminatorRelocation?.completedYear).toBe(year + 3);
    expect(stepped.venus.settlements[destination.id]?.population).toBe(720_000);
    expect(stepped.venus.terminatorRelocation).toEqual(coalesced.venus.terminatorRelocation);
    expect(stepped.venus.settlements).toEqual(coalesced.venus.settlements);
    expect(applyTerminatorRelocationArrivals(stepped, year + 4)).toBe(stepped);
  });

  it('uses the annual root to deliver relocation arrivals without source-city growth or replay', () => {
    const { game, city, destination, year, allocations } = setup();
    const cost = game.quoteVenusTerminatorRelocation(city.id, allocations);
    if (!cost) throw new Error('Expected a complete relocation quote');
    expect(game.startVenusTerminatorRelocation({ id: 'annual-root-relocation', cityId: city.id,
      claimedYear: year, allocations, expectedCost: cost })).toBe(true);
    const annual = buildColonizationAnnualInput(game.colonization(), year + 1,
      TestBed.inject(DataService), game.terraforming(), game.mercuryResources(),
      game.mercuryAvailableResources(), false);
    if (!annual) throw new Error('Expected canonical annual input');
    expect(annual.growthCandidates.some(item => item.kind === 'terminator')).toBe(false);
    const cloudGrowth = annual.growthCandidates.find(item =>
      item.kind === 'cloud' && item.settlementId === destination.id)?.wholeResidents ?? 0;
    const result = settleColonizationAnnualEconomy(annual.query);
    expect(game.commitColonizationAnnualSettlement(annual, result)).toBe(true);
    expect(game.colonization().venus.terminatorCities[city.id]?.population).toBe(400_000);
    expect(game.colonization().venus.settlements[destination.id]?.population)
      .toBe(destination.population + cloudGrowth + 200_000);
    const committed = snapshot(game);
    expect(game.commitColonizationAnnualSettlement(annual, result)).toBe(false);
    expect(snapshot(game)).toEqual(committed);
  });
});

function setup(): {
  readonly game: GameStateService;
  readonly city: ReturnType<typeof createTerminatorCityTestRecord>;
  readonly destination: ReturnType<typeof createCloudSettlementTestRecord>;
  readonly year: number;
  readonly allocations: readonly TerminatorRelocationAllocation[];
} {
  configureColonizationTest('venus');
  const game = TestBed.inject(GameStateService);
  const definition = preparedColonizationContracts.terminator?.definition;
  if (!definition) throw new Error('Expected prepared Terminator definition');
  const year = game.gameYear();
  const city = createTerminatorCityTestRecord({ id: 'relocating-city', name: 'Terminus',
    routeId: definition.routeId, commissionedYear: year, population: 600_000 });
  const destination = createCloudSettlementTestRecord({ id: 'relocation-destination', population: 120_000 });
  const componentIds = definition.basePackages.map(item => item.componentId);
  const project = { kind: 'terminator_commission' as const, id: 'relocation-base-project',
    cityId: city.id, name: city.name, routeId: city.routeId, startedYear: year,
    requiredComponentIds: componentIds, completedComponentIds: componentIds, completedYear: year };
  const current = game.colonization();
  const state: ColonizationState = { ...current, venus: { ...current.venus, isUnlocked: true,
    settlements: { [destination.id]: destination },
    cloudSettlementOperatingStates: { [destination.id]: 'natural_buoyancy' },
    terminatorCities: { [city.id]: city }, terminatorProjects: { [project.id]: project } } };
  game.setColonizationState(state);
  game.updateMercuryResources({ commonOre: 100_000, rareMetals: 100_000, polarVolatiles: 100_000 });
  game.beginAnnualMercuryAccounting(year);
  const allocations: readonly TerminatorRelocationAllocation[] = [{
    target: { kind: 'existing_settlement', planetId: 'venus', settlementId: destination.id },
    residents: city.population, arrived: 0,
  }];
  return { game, city, destination, year, allocations };
}

function snapshot(game: GameStateService) {
  return { ...game.serialise(), saveTimestamp: 0 };
}

function half(cost: Readonly<ResourceStore>): ResourceStore {
  return { commonOre: Math.ceil(cost.commonOre / 2), rareMetals: Math.ceil(cost.rareMetals / 2),
    polarVolatiles: Math.ceil(cost.polarVolatiles / 2) };
}

function subtract(left: Readonly<ResourceStore>, right: Readonly<ResourceStore>): ResourceStore {
  return { commonOre: left.commonOre - right.commonOre, rareMetals: left.rareMetals - right.rareMetals,
    polarVolatiles: left.polarVolatiles - right.polarVolatiles };
}
