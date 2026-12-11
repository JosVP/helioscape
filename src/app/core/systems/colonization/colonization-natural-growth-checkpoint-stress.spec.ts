import { describe, expect, it } from 'vitest';
import type { NaturalGrowthQuery } from '../../models/colonization-natural-growth.model';
import type { OrdinarySettlementRecord, SettlementFocus } from '../../models/colonization-settlement.model';
import { isOrdinarySettlementRecord } from '../../models/colonization-settlement.validation';
import { getNaturalGrowthIncrement } from './colonization-natural-growth';
import { allocatePopulationIncrement } from './colonization-secondary-focus';
import { authoredPopulationTuning, growthFixture, ordinaryFixture, populationRegionSize } from './colonization-population-test-fixtures';
import { appliedSettlement } from './colonization-secondary-focus-test-fixtures';

const focuses: readonly SettlementFocus[] = ['agriculture', 'mining', 'city'];
const pairs = focuses.flatMap(primary => focuses.filter(secondary => secondary !== primary)
  .map(secondary => ({ primary, secondary })));

/** Test-only annual-credit envelope. Not a runtime record or persisted game field. */
interface GrowthCheckpoint {
  readonly settlement: OrdinarySettlementRecord;
  readonly growthRemainder: number;
}

/** Synthetic dyadic base/ease/size, with fixed square-root pressure and no focus bonus. */
function query(settlement: OrdinarySettlementRecord, multiplier: number): NaturalGrowthQuery {
  return { ...growthFixture, population: settlement.population, primaryFocus: settlement.primaryFocus,
    planetId: settlement.planetId, regionId: settlement.regionId,
    regionSize: populationRegionSize(multiplier, settlement.planetId, settlement.regionId), habitabilityStars: 1,
    populationTuning: { ...authoredPopulationTuning, softCapacityPerHabitabilityStar: 1024 },
    growthTuning: { baseAnnualGrowthRate: 0.0625, baseGrowthEase: 1, habitabilityEasePerStar: 0 } };
}

function expectedProposal(population: number, multiplier: number): number {
  return population * (1 / 16 / (1 + Math.sqrt(population / (1024 * multiplier))));
}

function expectedHistory(initial: OrdinarySettlementRecord, total: number): OrdinarySettlementRecord {
  const anchor = BigInt(initial.population);
  const added = BigInt(total) - anchor;
  const target = (anchor + 1n) / 2n;
  const assigned = added <= target ? added : (added + 2n * target) / 3n;
  const residue = added <= target ? 0n : (added - target) % 3n;
  if (initial.secondaryFocus === null) return { ...initial, population: total };
  return { ...initial, population: total, secondaryFocus: { ...initial.secondaryFocus,
    assignedPopulation: Number(assigned), splitRemainder: residue === 0n ? 0 : residue === 1n ? 1 : 2 } };
}

function advance(initial: GrowthCheckpoint, years: number, multiplier: number): GrowthCheckpoint {
  let latest = initial;
  for (let year = 0; year < years; year += 1) {
    const before = JSON.stringify(latest);
    const proposal = getNaturalGrowthIncrement(query(latest.settlement, multiplier));
    expect(proposal.status).toBe('proposed');
    if (proposal.status !== 'proposed') throw new Error('Expected pure proposal');
    const expected = expectedProposal(latest.settlement.population, multiplier);
    expect(proposal.increment).toBe(expected);
    const accrued = latest.growthRemainder + proposal.increment;
    const increment = Math.floor(accrued); // Exactly once per completed-year credit, never per proposal.
    const expectedCredit = Math.floor(latest.growthRemainder + expected);
    expect(Number.isSafeInteger(increment)).toBe(true);
    const natural = allocatePopulationIncrement({ settlement: latest.settlement, increment, fundingConfirmed: true });
    const arrival = allocatePopulationIncrement({ settlement: latest.settlement, increment: expectedCredit, fundingConfirmed: true });
    expect(natural).toEqual(arrival);
    expect(JSON.stringify(latest)).toBe(before);
    latest = { settlement: appliedSettlement(natural), growthRemainder: accrued - increment };
    expect(isOrdinarySettlementRecord(latest.settlement)).toBe(true);
    expect(Number.isSafeInteger(latest.settlement.population)).toBe(true);
    expect(latest.growthRemainder).toBeGreaterThanOrEqual(0);
    expect(latest.growthRemainder).toBeLessThan(1);
    expect(Object.hasOwn(latest.settlement, 'growthRemainder')).toBe(false);
  }
  return latest;
}

function oracle(initial: OrdinarySettlementRecord, years: number, multiplier: number): GrowthCheckpoint {
  let population = initial.population;
  let growthRemainder = 0;
  for (let year = 0; year < years; year += 1) {
    const accrued = growthRemainder + expectedProposal(population, multiplier);
    const completed = Math.floor(accrued);
    population += completed;
    growthRemainder = accrued - completed;
  }
  return { settlement: expectedHistory(initial, population), growthRemainder };
}

function jsonCheckpoint(source: GrowthCheckpoint): GrowthCheckpoint {
  const parsed: unknown = JSON.parse(JSON.stringify(source));
  if (typeof parsed !== 'object' || parsed === null || !('settlement' in parsed)
    || !isOrdinarySettlementRecord(parsed.settlement) || !('growthRemainder' in parsed)
    || typeof parsed.growthRemainder !== 'number' || !Number.isFinite(parsed.growthRemainder)
    || parsed.growthRemainder < 0 || parsed.growthRemainder >= 1) throw new Error('Invalid test checkpoint');
  return { settlement: parsed.settlement, growthRemainder: parsed.growthRemainder };
}

describe('Plan10-C test-only fractional carry checkpoints (not runtime/economic replay)', () => {
  it('matches independent perfect-square pressure expectations without a tunable exponent', () => {
    for (const [population, pressure] of [[0, 0], [1024, 1], [4096, 2], [16384, 4]]) {
      expect(getNaturalGrowthIncrement(query({ ...ordinaryFixture, population }, 1))).toEqual({
        status: 'proposed', softCapacity: 1024, annualGrowthRate: 1 / (16 * (1 + pressure)),
        increment: population / (16 * (1 + pressure)),
      });
    }
  });

  it.each(pairs)('$primary + $secondary advances latest snapshots across repeated JSON checkpoints',
    ({ primary, secondary }) => {
      let distinguishesFounderReplay = false;
      for (const multiplier of [0.7, 1, 1.5]) {
        for (const population of [0, 1, 1023, 1024, 4097]) {
          // P=0/1 are accounting fixtures only, not eligible Developed activation/founding.
          const initial: OrdinarySettlementRecord = { ...ordinaryFixture, population, primaryFocus: primary,
            secondaryFocus: { focus: secondary, activationPrimaryPopulation: population,
              assignedPopulation: 0, splitRemainder: 0 } };
          const before = JSON.stringify(initial);
          const expected = oracle(initial, 32, multiplier);
          const checkpoint: GrowthCheckpoint = { settlement: initial, growthRemainder: 0 };
          const continuous = advance(checkpoint, 32, multiplier);
          let resumed = checkpoint;
          let elapsed = 0;
          for (const years of [0, 1, 2, 5, 3, 8, 13, 0]) {
            resumed = advance(jsonCheckpoint(resumed), years, multiplier);
            elapsed += years;
            expect(resumed).toEqual(oracle(initial, elapsed, multiplier));
          }
          expect(resumed).toEqual(expected);
          expect(continuous).toEqual(expected);
          let annual = checkpoint;
          for (let year = 0; year < 32; year += 1) annual = advance(annual, 1, multiplier);
          expect(annual).toEqual(continuous);
          expect(JSON.stringify(initial)).toBe(before);
          expect(Object.isFrozen(initial)).toBe(false);
          expect(Object.isFrozen(initial.secondaryFocus)).toBe(false);
          distinguishesFounderReplay ||= expected.settlement.population
            !== population + Math.floor(32 * expectedProposal(population, multiplier));
        }
      }
      expect(distinguishesFounderReplay).toBe(true);
    });

  it('tiny proposals eventually credit a whole resident instead of being discarded each year', () => {
    const initial = { ...ordinaryFixture, population: 1 };
    const first = advance({ settlement: initial, growthRemainder: 0 }, 1, 1);
    expect(first.settlement.population).toBe(1);
    expect(first.growthRemainder).toBeGreaterThan(0);
    const resumed = advance(jsonCheckpoint(first), 31, 1);
    expect(resumed).toEqual(oracle(initial, 32, 1));
    expect(resumed.settlement.population).toBeGreaterThan(1);
    expect(Math.floor(expectedProposal(1, 1))).toBe(0);
    expect(advance({ settlement: initial, growthRemainder: 0 }, 0, 1).settlement).toBe(initial);
  });
});