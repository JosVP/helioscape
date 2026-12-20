import { describe, expect, it } from 'vitest';
import type { ResourceStore } from '@app/core/models';
import type { ColonyResourceAmounts } from '../../models/colonization-economy.model';
import {
  beginMercuryAnnualLedger, createMercuryAnnualResourceLedger, recordMercuryColonizationImports,
  recordMercuryMining, recordMercurySink, settleMercuryMiningProduction,
} from './mercury-annual-resource-ledger.reducer';

const zero: ResourceStore = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };
const zeroColony: ColonyResourceAmounts = { food: 0, minerals: 0, components: 0 };

describe('Mercury annual resource ledger', () => {
  it('accumulates annual production and categorized bills, including per-planet imports', () => {
    let ledger = createMercuryAnnualResourceLedger(2040);
    ledger = recordMercuryMining(ledger, 2040, { ...zero, commonOre: 12 }, zero);
    ledger = recordMercuryColonizationImports(ledger, 2040, {
      mars: { ...zero, commonOre: 2 },
      venus: { ...zero, rareMetals: 3 },
    }, {
      mars: { ...zeroColony, food: 40 },
      venus: { ...zeroColony, minerals: 5 },
    }, {
      mars: { ...zeroColony, components: 2 },
      venus: zeroColony,
    });
    ledger = recordMercurySink(ledger, 2040, 'settlerTransport', { ...zero, polarVolatiles: 1 });

    expect(ledger).toMatchObject({
      miningProduction: { commonOre: 12 },
      colonyImports: { commonOre: 2, rareMetals: 3, polarVolatiles: 0 },
      colonyImportPaymentsByPlanet: {
        mars: { commonOre: 2, rareMetals: 0, polarVolatiles: 0 },
        venus: { commonOre: 0, rareMetals: 3, polarVolatiles: 0 },
      },
      colonyImportedTonnesByPlanet: {
        mars: { food: 40, minerals: 0, components: 0 },
        venus: { food: 0, minerals: 5, components: 0 },
      },
      colonyUnmetTonnesByPlanet: {
        mars: { food: 0, minerals: 0, components: 2 },
        venus: { food: 0, minerals: 0, components: 0 },
      },
      settlerTransport: { commonOre: 0, rareMetals: 0, polarVolatiles: 1 },
    });
  });

  it('restarts accounting only when a new year begins and rejects unsafe totals', () => {
    const previous = recordMercuryMining(null, 2040, { ...zero, commonOre: 10 },
      { ...zero, commonOre: 0.5 });
    expect(beginMercuryAnnualLedger(previous, 2040)).toBe(previous);
    expect(beginMercuryAnnualLedger(previous, 2041)).toMatchObject({
      year: 2041, miningProduction: zero, miningProductionRemainder: { ...zero, commonOre: 0.5 },
      colonyImports: zero,
    });
    expect(beginMercuryAnnualLedger(previous, 2039)).toMatchObject({
      year: 2039, miningProduction: zero, miningProductionRemainder: zero,
    });
    expect(() => recordMercuryMining(previous, 2040,
      { ...zero, commonOre: Number.MAX_SAFE_INTEGER }, zero)).toThrow(RangeError);
  });

  it('credits only whole mining output and carries fractional output between years', () => {
    const first = settleMercuryMiningProduction(
      { commonOre: 0.5, rareMetals: 0.75, polarVolatiles: 0 },
      zero,
    );
    expect(first).toEqual({
      production: zero,
      remainder: { commonOre: 0.5, rareMetals: 0.75, polarVolatiles: 0 },
    });

    const second = settleMercuryMiningProduction(
      { commonOre: 0.5, rareMetals: 0.5, polarVolatiles: 0.5 },
      first.remainder,
    );
    expect(second).toEqual({
      production: { commonOre: 1, rareMetals: 1, polarVolatiles: 0 },
      remainder: { commonOre: 0, rareMetals: 0.25, polarVolatiles: 0.5 },
    });
  });
});
