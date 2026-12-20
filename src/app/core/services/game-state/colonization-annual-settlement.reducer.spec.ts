import { describe, expect, it } from 'vitest';
import type { ColonizationAnnualInput } from '../../systems/colonization/colonization-annual-input';
import { settleColonizationAnnualEconomy } from '../../systems/colonization/colonization-annual-economy';
import { createCloudSettlementTestRecord, createColonizationPlanetTestState,
  createOrdinarySettlementTestRecord, createTerminatorCityTestRecord }
  from '../../testing/colonization-state-test-fixtures';
import { applyColonizationAnnualSettlement } from './colonization-annual-settlement.reducer';
import { createInitialOuterResearchOutposts } from '../../models/colonization-outpost-world';

const conversions = {
  foodTonnesPerCommonOre: 100_000,
  mineralsTonnesPerCommonOre: 36_000,
  componentsTonnesPerCommonOre: 6_000,
  foodPolarVolatilesFractionBeforeFusionDrives: 0.05,
  foodPolarVolatilesFractionAfterFusionDrives: 0.005,
};

function setup(): {
  readonly input: ColonizationAnnualInput;
  readonly resources: { commonOre: number; rareMetals: number; polarVolatiles: number };
  readonly available: { commonOre: number; rareMetals: number; polarVolatiles: number };
} {
  const mars = createColonizationPlanetTestState('mars');
  const venus = createColonizationPlanetTestState('venus');
  const state = { mars, venus, earthSettlerPool: { availableSettlers: 0,
    allocations: [], firstUnlockYear: null, lastGrantYear: null }, annualResourceLedger: null,
  outerWorldResearchOutposts: createInitialOuterResearchOutposts() };
  const resources = { commonOre: 2, rareMetals: 1, polarVolatiles: 3 };
  const available = { commonOre: 1, rareMetals: 1, polarVolatiles: 2 };
  const input: ColonizationAnnualInput = {
    basisState: state,
    basisResources: resources,
    basisAvailableResources: available,
    stateAfterProductionCredit: state,
    growthCandidates: [],
    query: { year: 2034, planets: [
      { planetId: 'mars', annualProduction: { food: 0, minerals: 0, components: 0 },
        annualConsumption: { food: 100_000, minerals: 0, components: 0 },
        reserveStock: { food: 0, minerals: 0, components: 0 } },
      { planetId: 'venus', annualProduction: { food: 0, minerals: 0, components: 0 },
        annualConsumption: { food: 0, minerals: 0, components: 0 },
        reserveStock: { food: 0, minerals: 0, components: 0 } },
    ], availableResources: available, reserveCapacityConsumptionRatio: 1.2,
    conversions, fusionDrivesUnlocked: false },
  };
  return { input, resources, available };
}

describe('applyColonizationAnnualSettlement', () => {
  it('commits annual reserves and paid invoices together while preserving unrelated reservations', () => {
    const { input, resources, available } = setup();
    const funding = settleColonizationAnnualEconomy(input.query);
    const result = applyColonizationAnnualSettlement(input.basisState, resources, available, input, funding);
    expect(result.applied).toBe(true);
    expect(result.resources).toEqual({ commonOre: 1, rareMetals: 1, polarVolatiles: 2 });
    expect(result.colonization.mars.reserves.food).toBe(0);
    expect(result.colonization.earthSettlerPool).toBe(input.basisState.earthSettlerPool);
  });

  it('credits natural growth without an affordability gate and retains unpaid import shortfalls', () => {
    const { input, resources, available } = setup();
    const settlement = createOrdinarySettlementTestRecord('mars');
    const state = { ...input.basisState, mars: { ...input.basisState.mars,
      settlements: { [settlement.id]: settlement } } };
    const annualInput = { ...input, basisState: state, stateAfterProductionCredit: state,
      growthCandidates: [{ kind: 'ordinary' as const, planetId: 'mars' as const, settlementId: settlement.id,
        wholeResidents: 3, fractionalProgress: 0.25 }] };
    const funding = settleColonizationAnnualEconomy(annualInput.query);
    const committed = applyColonizationAnnualSettlement(state, resources, available, annualInput, funding);
    expect(committed.applied).toBe(true);
    expect(committed.colonization.mars.settlements[settlement.id]?.population).toBe(120_003);
    expect(committed.colonization.mars.settlements[settlement.id]?.progress.naturalGrowth).toBe(0.25);

    const noFunding = { ...available, commonOre: 0 };
    const shortInput = { ...annualInput, basisAvailableResources: noFunding,
      query: { ...annualInput.query, availableResources: noFunding } };
    const shortfall = settleColonizationAnnualEconomy(shortInput.query);
    const held = applyColonizationAnnualSettlement(state, resources, noFunding, shortInput, shortfall);
    expect(held.applied).toBe(true);
    expect(held.colonization.mars.settlements[settlement.id]?.population).toBe(120_003);
    expect(held.colonization.mars.settlements[settlement.id]?.progress.naturalGrowth).toBe(0.25);
  });

  it('commits scheduled Terminator relocation arrivals in the annual settlement transaction', () => {
    const { input, resources, available } = setup();
    const year = input.query.year - 1;
    const city = createTerminatorCityTestRecord({ id: 'annual-relocation-city',
      commissionedYear: year, population: 600_000 });
    const destination = createCloudSettlementTestRecord({ id: 'annual-relocation-destination' });
    const relocation = { id: 'annual-relocation', cityId: city.id, startedYear: year,
      sourcePopulation: city.population, paidCost: { commonOre: 1, rareMetals: 1, polarVolatiles: 1 },
      allocations: [{ target: { kind: 'existing_settlement' as const, planetId: 'venus' as const,
        settlementId: destination.id }, residents: city.population, arrived: 0 }], completedYear: null };
    const state = { ...input.basisState, venus: { ...input.basisState.venus,
      settlements: { [destination.id]: destination }, terminatorCities: { [city.id]: city },
      terminatorRelocation: relocation } };
    const annualInput = { ...input, basisState: state, stateAfterProductionCredit: state };
    const funding = settleColonizationAnnualEconomy(annualInput.query);
    const result = applyColonizationAnnualSettlement(state, resources, available, annualInput, funding);

    expect(result.applied).toBe(true);
    expect(result.colonization.venus.terminatorCities[city.id]?.population).toBe(400_000);
    expect(result.colonization.venus.settlements[destination.id]?.population).toBe(320_000);
    expect(result.colonization.venus.terminatorRelocation?.allocations[0]?.arrived).toBe(200_000);
  });

  it('rejects a stale state or resource snapshot without applying partial facts', () => {
    const { input, resources, available } = setup();
    const funding = settleColonizationAnnualEconomy(input.query);
    const stale = { ...input.basisState };
    expect(applyColonizationAnnualSettlement(stale, resources, available, input, funding).applied).toBe(false);
    expect(applyColonizationAnnualSettlement(input.basisState, { ...resources }, available, input, funding).applied)
      .toBe(false);
  });

  it('rejects malformed or unaffordable currency results at the mutation boundary', () => {
    const { input, resources, available } = setup();
    const funding = settleColonizationAnnualEconomy(input.query);
    if (funding.status !== 'ready') throw new Error('Expected annual funding result');
    const forged = { ...funding, payment: { ...funding.payment, commonOre: 2 },
      remainingResources: { ...funding.remainingResources, commonOre: -1 } };
    expect(applyColonizationAnnualSettlement(input.basisState, resources, available, input, forged).applied)
      .toBe(false);
    const forgedReserves = { ...funding, planets: funding.planets.map((planet, index) => index === 0
      ? { ...planet, endingReserves: { ...planet.endingReserves, food: planet.endingReserves.food + 1 } }
      : planet) };
    expect(applyColonizationAnnualSettlement(input.basisState, resources, available, input, forgedReserves).applied)
      .toBe(false);
  });

  it('rejects forged fulfillment when the canonical annual invoice has an unmet balance', () => {
    const { input, resources, available } = setup();
    const noFunding = { ...available, commonOre: 0 };
    const shortInput = { ...input, basisAvailableResources: noFunding,
      query: { ...input.query, availableResources: noFunding } };
    const shortfall = settleColonizationAnnualEconomy(shortInput.query);
    if (shortfall.status !== 'ready') throw new Error('Expected annual shortfall result');
    const forged = { ...shortfall, planets: shortfall.planets.map((planet, index) => index === 0
      ? { ...planet, unmet: { ...planet.unmet, food: 0 } }
      : planet) };
    expect(applyColonizationAnnualSettlement(input.basisState, resources, noFunding, shortInput, forged).applied)
      .toBe(false);
  });
});
