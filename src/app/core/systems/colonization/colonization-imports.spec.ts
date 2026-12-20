import { describe, expect, it } from 'vitest';
import economyJson from '../../../../../public/data/colonization/economy.json';
import { isColonizationImportCostResult } from '../../models/colonization-imports.validation';
import { getColonizationImportCost } from './colonization-imports';

describe('approved colonization import conversion', () => {
  const conversions = economyJson.importConversions;

  it('uses the approved rates and applies the volatile surcharge to Food commonOre only', () => {
    const food = getColonizationImportCost({
      deficitsTonnes: { food: 20_000_000, minerals: 0, components: 0 },
      fusionDrivesUnlocked: false,
      conversions,
    });
    const foodAfterFusion = getColonizationImportCost({
      deficitsTonnes: { food: 20_000_000, minerals: 0, components: 0 },
      fusionDrivesUnlocked: true,
      conversions,
    });
    const minerals = getColonizationImportCost({
      deficitsTonnes: { food: 0, minerals: 36_000, components: 0 },
      fusionDrivesUnlocked: false,
      conversions,
    });
    const components = getColonizationImportCost({
      deficitsTonnes: { food: 0, minerals: 0, components: 6_000 },
      fusionDrivesUnlocked: false,
      conversions,
    });
    expect(food).toEqual({ status: 'ready', cost: { commonOre: 200, rareMetals: 0, polarVolatiles: 10 } });
    expect(foodAfterFusion).toEqual({
      status: 'ready', cost: { commonOre: 200, rareMetals: 0, polarVolatiles: 1 },
    });
    expect(minerals).toEqual({ status: 'ready', cost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 } });
    expect(components).toEqual({ status: 'ready', cost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 } });
  });

  it('aggregates all commonOre charges and rounds each resource up once', () => {
    const result = getColonizationImportCost({
      deficitsTonnes: { food: 25_000, minerals: 9_000, components: 1_500 },
      fusionDrivesUnlocked: false,
      conversions,
    });
    expect(result).toEqual({ status: 'ready', cost: { commonOre: 1, rareMetals: 0, polarVolatiles: 1 } });
  });

  it('returns zero cost for zero deficits and freezes a valid resource-only result', () => {
    const result = getColonizationImportCost({
      deficitsTonnes: { food: 0, minerals: 0, components: 0 },
      fusionDrivesUnlocked: true,
      conversions,
    });
    expect(result).toEqual({ status: 'ready', cost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 } });
    expect(Object.isFrozen(result)).toBe(true);
    if (result.status === 'ready') expect(Object.isFrozen(result.cost)).toBe(true);
    expect(isColonizationImportCostResult(result)).toBe(true);
  });

  it.each([
    null,
    {},
    { deficitsTonnes: { food: -1, minerals: 0, components: 0 }, fusionDrivesUnlocked: false, conversions },
    { deficitsTonnes: { food: 1, minerals: 0, components: 0 }, fusionDrivesUnlocked: 0, conversions },
    { deficitsTonnes: { food: 1, minerals: 0, components: 0 }, fusionDrivesUnlocked: false,
      conversions: { ...conversions, foodTonnesPerCommonOre: 0 } },
  ])('rejects malformed or negative inputs: %j', query => {
    expect(getColonizationImportCost(query)).toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('rejects positive costs that underflow and whole-unit amounts beyond the safe range', () => {
    expect(getColonizationImportCost({
      deficitsTonnes: { food: Number.MIN_VALUE, minerals: 0, components: 0 },
      fusionDrivesUnlocked: false,
      conversions,
    })).toEqual({ status: 'rejected', reason: 'arithmetic_precision' });
    expect(getColonizationImportCost({
      deficitsTonnes: { food: Number.MAX_VALUE, minerals: 0, components: 0 },
      fusionDrivesUnlocked: false,
      conversions,
    })).toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
  });
});
