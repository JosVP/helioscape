import { describe, expect, it } from 'vitest';
import type { NaturalGrowthQuery } from '../../models/colonization-natural-growth.model';
import type { OrdinarySettlementRecord, SettlementFocus } from '../../models/colonization-settlement.model';
import { isOrdinarySettlementRecord } from '../../models/colonization-settlement.validation';
import { getNaturalGrowthIncrement } from './colonization-natural-growth';
import { allocatePopulationIncrement } from './colonization-secondary-focus';
import { growthFixture, ordinaryFixture } from './colonization-population-test-fixtures';
import { appliedSettlement } from './colonization-secondary-focus-test-fixtures';

const focuses: readonly SettlementFocus[] = ['agriculture', 'mining', 'city'];
const pairs = focuses.flatMap(primary => focuses.filter(secondary => secondary !== primary)
  .map(secondary => ({ primary, secondary })));
const focusNumerator = { agriculture: 2n, mining: 1n, city: 4n } as const;

/** Synthetic dyadic parameters permit independent integer-rational expectations. No approved tuning. */
function query(population: number, primaryFocus: SettlementFocus, exponent: number): NaturalGrowthQuery {
  return { ...growthFixture, population, primaryFocus, habitabilityStars: 1, roleModifier: 0.5,
    populationTuning: { softCapacityPerHabitabilityStar: 1024,
      tierThresholds: { established: 0.15, developed: 0.4, highly_developed: 0.75 } },
    growthTuning: { baseAnnualGrowthRate: 0.0625, baseGrowthEase: 1, habitabilityEasePerStar: 0,
      diminishingExponent: exponent, growthByFocus: { agriculture: 1, mining: 0.5, city: 2 } } };
}

function expectedIncrement(population: number, primary: SettlementFocus, exponent: number): number {
  const p = BigInt(population);
  const capacityPower = 1024n ** BigInt(exponent);
  // rate = (1/16) * (focusNumerator/2) * (1/2) / (1 + (P/1024)^exponent).
  return Number(p * capacityPower * focusNumerator[primary]
    / (64n * (capacityPower + p ** BigInt(exponent))));
}

function expectedHistory(initial: OrdinarySettlementRecord, total: number): OrdinarySettlementRecord {
  const anchor = BigInt(initial.population);
  const added = BigInt(total) - anchor;
  const target = (anchor + 1n) / 2n;
  const assigned = added <= target ? added : (added + 2n * target) / 3n;
  const residue = added <= target ? 0n : (added - target) % 3n;
  if (initial.secondaryFocus === null) throw new Error('Expected activation facts');
  return { ...initial, population: total, secondaryFocus: { ...initial.secondaryFocus,
    assignedPopulation: Number(assigned), splitRemainder: residue === 0n ? 0 : residue === 1n ? 1 : 2 } };
}

function advance(initial: OrdinarySettlementRecord, years: number, exponent: number): OrdinarySettlementRecord {
  let latest = initial;
  for (let year = 0; year < years; year += 1) {
    const before = JSON.stringify(latest);
    const proposal = getNaturalGrowthIncrement(query(latest.population, latest.primaryFocus, exponent));
    expect(proposal.status).toBe('proposed');
    if (proposal.status !== 'proposed') throw new Error('Expected pure proposal');
    const increment = expectedIncrement(latest.population, latest.primaryFocus, exponent);
    expect(proposal.increment).toBe(increment);
    // Separate equal arrival amount is oracle-derived, not copied from the proposal.
    const natural = allocatePopulationIncrement({ settlement: latest, increment: proposal.increment, fundingConfirmed: true });
    const arrival = allocatePopulationIncrement({ settlement: latest, increment, fundingConfirmed: true });
    expect(natural).toEqual(arrival);
    const rejected = allocatePopulationIncrement({ settlement: latest, increment, fundingConfirmed: false });
    expect(rejected).toEqual({ status: 'rejected', reason: 'funding_required', settlement: latest });
    expect(rejected.settlement).toBe(latest);
    expect(JSON.stringify(latest)).toBe(before);
    latest = appliedSettlement(natural);
    expect(isOrdinarySettlementRecord(latest)).toBe(true);
  }
  return latest;
}

describe('Plan03 pure fixed-environment growth checkpoints (not economic replay)', () => {
  it.each(pairs)('$primary + $secondary advances latest snapshots across repeated JSON checkpoints',
    ({ primary, secondary }) => {
      let distinguishesFounderReplay = false;
      for (const exponent of [1, 2]) {
        for (const population of [0, 1, 1023, 1024, 4097]) {
          // P=0/1 are accounting fixtures only, not eligible Developed activation/founding.
          const initial: OrdinarySettlementRecord = { ...ordinaryFixture, population, primaryFocus: primary,
            secondaryFocus: { focus: secondary, activationPrimaryPopulation: population,
              assignedPopulation: 0, splitRemainder: 0 } };
          const before = JSON.stringify(initial);
          let expectedTotal = population;
          for (let year = 0; year < 32; year += 1) {
            expectedTotal += expectedIncrement(expectedTotal, primary, exponent);
          }
          const expected = expectedHistory(initial, expectedTotal);
          const continuous = advance(initial, 32, exponent);
          let resumed = initial;
          let prefixTotal = population;
          for (const years of [0, 1, 2, 5, 3, 8, 13, 0]) {
            const checkpoint: unknown = JSON.parse(JSON.stringify(resumed));
            if (!isOrdinarySettlementRecord(checkpoint)) throw new Error('Invalid prepared checkpoint');
            resumed = advance(checkpoint, years, exponent);
            for (let year = 0; year < years; year += 1) prefixTotal += expectedIncrement(prefixTotal, primary, exponent);
            expect(resumed).toEqual(expectedHistory(initial, prefixTotal));
          }
          expect(resumed).toEqual(expected);
          expect(continuous).toEqual(expected);
          expect(JSON.stringify(initial)).toBe(before);
          expect(Object.isFrozen(initial)).toBe(false);
          expect(Object.isFrozen(initial.secondaryFocus)).toBe(false);
          // Flooring can legitimately keep positive increments constant over this whole interval.
          distinguishesFounderReplay ||= expectedTotal !== population + 32 * expectedIncrement(population, primary, exponent);
        }
      }
      expect(distinguishesFounderReplay).toBe(true);
    });
});