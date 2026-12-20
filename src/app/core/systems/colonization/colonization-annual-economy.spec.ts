import { describe, expect, it } from 'vitest';
import type { ColonizationAnnualEconomyQuery } from '../../models/colonization-annual-economy.model';
import { settleColonizationAnnualEconomy } from './colonization-annual-economy';

const conversions = {
  foodTonnesPerCommonOre: 100_000,
  mineralsTonnesPerCommonOre: 36_000,
  componentsTonnesPerCommonOre: 6_000,
  foodPolarVolatilesFractionBeforeFusionDrives: 0.05,
  foodPolarVolatilesFractionAfterFusionDrives: 0.005,
};

function query(overrides: Partial<ColonizationAnnualEconomyQuery> = {}): ColonizationAnnualEconomyQuery {
  return {
    year: 10,
    planets: [
      { planetId: 'mars', annualProduction: { food: 20, minerals: 0, components: 0 },
        annualConsumption: { food: 10, minerals: 0, components: 0 },
        reserveStock: { food: 20, minerals: 0, components: 0 } },
      { planetId: 'venus', annualProduction: { food: 0, minerals: 0, components: 0 },
        annualConsumption: { food: 100_000, minerals: 0, components: 0 },
        reserveStock: { food: 0, minerals: 0, components: 0 } },
    ],
    availableResources: { commonOre: 5, rareMetals: 0, polarVolatiles: 5 },
    reserveCapacityConsumptionRatio: 1.2,
    conversions,
    fusionDrivesUnlocked: false,
    ...overrides,
  };
}

describe('settleColonizationAnnualEconomy', () => {
  it('settles local production and reserves before charging the shared import budget', () => {
    const input = query();
    const result = settleColonizationAnnualEconomy(input);
    expect(result).toMatchObject({
      status: 'ready',
      payment: { commonOre: 1, rareMetals: 0, polarVolatiles: 1 },
      remainingResources: { commonOre: 4, rareMetals: 0, polarVolatiles: 4 },
    });
    if (result.status !== 'ready') return;
    expect(result.planets).toEqual([
      { planetId: 'mars', endingReserves: { food: 20, minerals: 0, components: 0 },
        requestedImports: { food: 0, minerals: 0, components: 0 },
        imported: { food: 0, minerals: 0, components: 0 },
        unmet: { food: 0, minerals: 0, components: 0 },
        payment: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 } },
      { planetId: 'venus', endingReserves: { food: 0, minerals: 0, components: 0 },
        requestedImports: { food: 100_000, minerals: 0, components: 0 },
        imported: { food: 100_000, minerals: 0, components: 0 },
        unmet: { food: 0, minerals: 0, components: 0 },
        payment: { commonOre: 1, rareMetals: 0, polarVolatiles: 1 } },
    ]);
    expect(input.planets[0].reserveStock.food).toBe(20);
  });

  it('retains existing stock above a shrunken capacity without storing new surplus', () => {
    const input = query({ planets: [
      { planetId: 'mars', annualProduction: { food: 100, minerals: 0, components: 0 },
        annualConsumption: { food: 1, minerals: 0, components: 0 },
        reserveStock: { food: 50, minerals: 0, components: 0 } },
      { planetId: 'venus', annualProduction: { food: 0, minerals: 0, components: 0 },
        annualConsumption: { food: 0, minerals: 0, components: 0 },
        reserveStock: { food: 0, minerals: 0, components: 0 } },
    ] });
    const result = settleColonizationAnnualEconomy(input);
    expect(result.status).toBe('ready');
    if (result.status === 'ready') expect(result.planets[0].endingReserves.food).toBe(50);
  });

  it('exposes an unfunded import shortfall and never creates a negative resource balance', () => {
    const result = settleColonizationAnnualEconomy(query({
      availableResources: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    }));
    expect(result.status).toBe('ready');
    if (result.status !== 'ready') return;
    expect(result.planets.find(planet => planet.planetId === 'venus')).toMatchObject({
      imported: { food: 0 }, unmet: { food: 100_000 },
    });
    expect(Object.values(result.remainingResources).every(value => value >= 0)).toBe(true);
  });

  it('rejects duplicate or fractional annual records before settlement', () => {
    const input = query();
    expect(settleColonizationAnnualEconomy({ ...input,
      planets: [input.planets[0], input.planets[0]] })).toMatchObject({
      status: 'rejected', reason: 'invalid_input',
    });
    expect(settleColonizationAnnualEconomy({ ...input, year: 1.5 })).toMatchObject({
      status: 'rejected', reason: 'invalid_input',
    });
  });
});
