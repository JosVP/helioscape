import { describe, expect, it } from 'vitest';
import type { ColonyResourceAmounts } from '../../models/colonization-economy.model';
import type { SettlementFocus } from '../../models/colonization-settlement.model';
import { isSettlementProductionResult } from '../../models/colonization-production-result.validation';
import { getSettlementConsumption } from './colonization-consumption';
import { economyRow, intervalQuery, planetQuery } from './colonization-economy-test-fixtures';
import { getPlanetEconomy } from './colonization-economy-snapshot';
import { getSettlementProduction } from './colonization-production';
import { economyTuning, populationTuning, productionTraits, secondaryRecord, productionRegionSize } from
  './colonization-production-consumption-test-fixtures';
import { settleResourceInterval } from './colonization-reserves';

const focuses = ['agriculture', 'mining', 'city'] as const;
const resources = ['food', 'minerals', 'components'] as const;
// Unequal matching traits catch swapping Food/Minerals/Components or their star dimensions.
const traits = { ...productionTraits, fertilityStars: 2, habitabilityStars: 3,
  authoredMineralsStars: 5, effectiveMineralsStars: 5 };
const resourceByFocus = { agriculture: 'food', mining: 'minerals', city: 'components' } as const;
// Independently reduced decimal rates: 1.2*0.7, 3*1.6, 0.3*1 at Developed.
const perResident = { agriculture: 0.84, mining: 4.8, city: 0.3 };

function zeroAmounts(): ColonyResourceAmounts {
  return { food: 0, minerals: 0, components: 0 };
}

describe('Plan04 cross-resource dimensional stress', () => {
  it.each(focuses)('%s uses only its matching trait; all residents still need all three goods', focus => {
    const row = { ...economyRow(focus, 1_500_000), characteristics: traits };
    const production = getSettlementProduction({ ...row, economyTuning, populationTuning });
    const expected = { ...zeroAmounts(), [resourceByFocus[focus]]: 1_500_000 * perResident[focus] };
    expect(production).toMatchObject({ status: 'ready', tier: 'developed', annualProduction: expected });
    expect(getSettlementConsumption({ settlement: row.settlement, economyTuning }))
      .toEqual({ status: 'ready', annualConsumption: { food: 600_000, minerals: 1_500_000, components: 150_000 } });
    // Alter ONLY nonmatching resource stars, retaining the same Developed tier.
    const unrelated = { ...traits,
      fertilityStars: focus === 'agriculture' ? 2 : 5,
      habitabilityStars: focus === 'city' ? 3 : 4,
      authoredMineralsStars: focus === 'mining' ? 5 : 1,
      effectiveMineralsStars: focus === 'mining' ? 5 : 1 };
    expect(getSettlementProduction({ ...row, characteristics: unrelated, economyTuning, populationTuning }))
      .toEqual(production);
  });

  const pairs: readonly (readonly [SettlementFocus, SettlementFocus])[] = focuses.flatMap(primary =>
    focuses.filter(secondary => secondary !== primary).map(secondary => [primary, secondary] as const));
  for (const multiplier of [0.25, 1, 2]) {
    it.each(pairs)(`primary %s / secondary %s derives D3 potential at size ${multiplier}`,
      (primaryFocus, secondaryFocus) => {
        const settlement = { ...secondaryRecord, primaryFocus,
          secondaryFocus: { ...secondaryRecord.secondaryFocus, focus: secondaryFocus,
            activationPrimaryPopulation: 1_000_000, assignedPopulation: 500_000, splitRemainder: 0 } };
        const capacity = 2_250_000 * multiplier;
        const modifier = multiplier === 0.25 ? 1.2 : multiplier === 1 ? 1 : 0.8;
        const rawSecondary = 500_000 * perResident[secondaryFocus] * modifier;
        const row = { settlement, characteristics: traits,
          regionSize: productionRegionSize(multiplier) };
        const expectedPrimary = { ...zeroAmounts(), [resourceByFocus[primaryFocus]]: 1_000_000 * perResident[primaryFocus] * modifier };
        const expectedSecondary = { ...zeroAmounts(),
          [resourceByFocus[secondaryFocus]]: Math.min(rawSecondary, 0.5 * capacity * perResident[secondaryFocus] * modifier) };
        const expected = { food: expectedPrimary.food + expectedSecondary.food,
          minerals: expectedPrimary.minerals + expectedSecondary.minerals,
          components: expectedPrimary.components + expectedSecondary.components };
        const produced = getSettlementProduction({ ...row, economyTuning, populationTuning });
        expect(isSettlementProductionResult(produced)).toBe(true);
        if (produced.status !== 'ready') throw new Error(JSON.stringify(produced));
        const displayed = getPlanetEconomy({ ...planetQuery(), settlements: [row] });
        if (displayed.status !== 'ready') throw new Error(JSON.stringify(displayed));
        // Fractional proposals retain IEEE-754 noise; compare every resource/role without rounding.
        for (const resource of resources) {
          expect(produced.primaryAnnualProduction[resource]).toBeCloseTo(expectedPrimary[resource], 6);
          expect(produced.secondaryAnnualProduction[resource]).toBeCloseTo(expectedSecondary[resource], 6);
          expect(produced.annualProduction[resource]).toBeCloseTo(expected[resource], 6);
          expect(displayed.snapshot.annualProduction[resource]).toBeCloseTo(expected[resource], 6);
        }
        expect(displayed.snapshot.annualConsumption)
          .toEqual({ food: 600_000, minerals: 1_500_000, components: 150_000 });
      });
  }

  it('high output stays uncapped through snapshot and interval; only stored stock hits 120%', () => {
    const query = planetQuery(4_000_000, 5);
    const displayed = getPlanetEconomy(query);
    if (displayed.status !== 'ready') throw new Error(JSON.stringify(displayed));
    const expectedProduction = { food: 9_216_000, minerals: 23_040_000, components: 2_304_000 };
    const expectedNeed = { food: 4_800_000, minerals: 12_000_000, components: 1_200_000 };
    for (const resource of resources) {
      expect(displayed.snapshot.annualProduction[resource]).toBeCloseTo(expectedProduction[resource], 6);
      expect(displayed.snapshot.annualConsumption[resource]).toBe(expectedNeed[resource]);
      expect(displayed.snapshot.productionCoverage[resource]).toBeCloseTo(1.92, 14);
      const cost = expectedNeed[resource] * 0.25;
      const result = settleResourceInterval({ ...intervalQuery,
        annualProduction: displayed.snapshot.annualProduction[resource], annualConsumption: expectedNeed[resource],
        startingStock: expectedNeed[resource], elapsedYears: 2, additionalCosts: cost });
      if (result.status !== 'ready') throw new Error(JSON.stringify(result));
      expect(result.endingStock).toBe(expectedNeed[resource] * 1.2);
      expect(result.localSupplyConsumedByCosts).toBe(cost);
      expect(result.wastedOutput / expectedNeed[resource]).toBeCloseTo(1.39, 14);
      expect(result.intervalProduction / expectedNeed[resource]).toBeCloseTo(3.84, 14);
      expect(result.uncoveredImports).toBe(0);
    }
  });
});