import { describe, expect, it } from 'vitest';
import economyJson from '../../../../../public/data/colonization/economy.json';
import { isColonizationRoutineImportFundingResult } from '../../models/colonization-import-funding.validation';
import { allocateColonizationRoutineImports } from './colonization-import-funding';

const conversions = economyJson.importConversions;

describe('proportional routine import funding', () => {
  it('funds both complete invoices when the shared budget covers them', () => {
    const result = allocateColonizationRoutineImports({
      year: 300,
      bills: [
        { planetId: 'venus', requestedTonnes: { food: 0, minerals: 36_000, components: 0 } },
        { planetId: 'mars', requestedTonnes: { food: 20_000_000, minerals: 0, components: 0 } },
      ],
      availableResources: { commonOre: 201, rareMetals: 0, polarVolatiles: 10 },
      fusionDrivesUnlocked: false,
      conversions,
    });
    expect(result).toMatchObject({
      status: 'ready',
      payment: { commonOre: 201, rareMetals: 0, polarVolatiles: 10 },
      remainingResources: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    });
    if (result.status !== 'ready') return;
    expect(result.invoices.find(invoice => invoice.planetId === 'mars')?.importedTonnes.food)
      .toBe(20_000_000);
    expect(result.invoices.find(invoice => invoice.planetId === 'venus')?.importedTonnes.minerals)
      .toBe(36_000);
    expect(isColonizationRoutineImportFundingResult(result)).toBe(true);
  });

  it('applies one invoice share to both planets instead of prorating currencies separately', () => {
    const result = allocateColonizationRoutineImports({
      year: 300,
      bills: [
        { planetId: 'mars', requestedTonnes: { food: 0, minerals: 4, components: 0 } },
        { planetId: 'venus', requestedTonnes: { food: 0, minerals: 4, components: 0 } },
      ],
      availableResources: { commonOre: 4, rareMetals: 0, polarVolatiles: 0 },
      fusionDrivesUnlocked: false,
      conversions: { ...conversions, mineralsTonnesPerCommonOre: 1 },
    });
    expect(result).toMatchObject({
      status: 'ready',
      payment: { commonOre: 4, rareMetals: 0, polarVolatiles: 0 },
    });
    if (result.status !== 'ready') return;
    expect(result.invoices.map(invoice => invoice.importedTonnes.minerals)).toEqual([2, 2]);
    expect(result.invoices.map(invoice => invoice.unmetTonnes.minerals)).toEqual([2, 2]);
  });

  it.each([
    [300, 'mars'],
    [301, 'venus'],
  ] as const)('alternates equal whole-tonne remainders in year %i', (year, expectedPlanet) => {
    const result = allocateColonizationRoutineImports({
      year,
      bills: [
        { planetId: 'venus', requestedTonnes: { food: 0, minerals: 1, components: 0 } },
        { planetId: 'mars', requestedTonnes: { food: 0, minerals: 1, components: 0 } },
      ],
      availableResources: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
      fusionDrivesUnlocked: false,
      conversions: { ...conversions, mineralsTonnesPerCommonOre: 1 },
    });
    expect(result).toMatchObject({ status: 'ready', payment: { commonOre: 1 } });
    if (result.status !== 'ready') return;
    expect(result.invoices.find(invoice => invoice.planetId === expectedPlanet)?.importedTonnes.minerals)
      .toBe(1);
    expect(result.invoices.find(invoice => invoice.planetId !== expectedPlanet)?.importedTonnes.minerals)
      .toBe(0);
  });

  it('keeps the Food invoice resource vector aligned under a one-invoice budget', () => {
    const result = allocateColonizationRoutineImports({
      year: 300,
      bills: [
        { planetId: 'mars', requestedTonnes: { food: 1, minerals: 0, components: 0 } },
        { planetId: 'venus', requestedTonnes: { food: 1, minerals: 0, components: 0 } },
      ],
      availableResources: { commonOre: 1, rareMetals: 0, polarVolatiles: 1 },
      fusionDrivesUnlocked: false,
      conversions: {
        ...conversions, foodTonnesPerCommonOre: 1,
        foodPolarVolatilesFractionBeforeFusionDrives: 1,
      },
    });
    expect(result).toMatchObject({
      status: 'ready',
      payment: { commonOre: 1, rareMetals: 0, polarVolatiles: 1 },
    });
    if (result.status !== 'ready') return;
    expect(result.invoices.find(invoice => invoice.planetId === 'mars')?.importedTonnes.food).toBe(1);
    expect(result.invoices.find(invoice => invoice.planetId === 'venus')?.importedTonnes.food).toBe(0);
  });

  it('rejects duplicate planets, fractional tonne requests and fractional budgets', () => {
    const base = {
      year: 300,
      bills: [
        { planetId: 'mars', requestedTonnes: { food: 1, minerals: 0, components: 0 } },
        { planetId: 'mars', requestedTonnes: { food: 1, minerals: 0, components: 0 } },
      ],
      availableResources: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
      fusionDrivesUnlocked: false,
      conversions,
    };
    expect(allocateColonizationRoutineImports(base)).toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(allocateColonizationRoutineImports({
      ...base, bills: [
        { planetId: 'mars', requestedTonnes: { food: 1.5, minerals: 0, components: 0 } },
        { planetId: 'venus', requestedTonnes: { food: 1, minerals: 0, components: 0 } },
      ],
    })).toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(allocateColonizationRoutineImports({
      ...base, bills: [
        { planetId: 'mars', requestedTonnes: { food: 1, minerals: 0, components: 0 } },
        { planetId: 'venus', requestedTonnes: { food: 1, minerals: 0, components: 0 } },
      ],
      availableResources: { commonOre: 1.5, rareMetals: 0, polarVolatiles: 0 },
    })).toEqual({ status: 'rejected', reason: 'invalid_input' });
  });
});
