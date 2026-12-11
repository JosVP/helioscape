import { describe, expect, it } from 'vitest';
import type { OrdinarySettlementRecord, SettlementFocus } from '../../models/colonization-settlement.model';
import { isOrdinarySettlementRecord } from '../../models/colonization-settlement.validation';
import { activateSecondaryFocus, allocatePopulationIncrement } from './colonization-secondary-focus';
import { ordinaryFixture, populationRegionSize } from './colonization-population-test-fixtures';
import { appliedSettlement, secondaryActivationFixture } from './colonization-secondary-focus-test-fixtures';

const focuses: readonly SettlementFocus[] = ['agriculture', 'mining', 'city'];
const pairs = focuses.flatMap(primary => focuses.filter(secondary => secondary !== primary)
  .map(secondary => ({ primary, secondary })));
const maximum = BigInt(Number.MAX_SAFE_INTEGER);

/** Closed-form history oracle, not production carry arithmetic or a fixture-generated expectation. */
function history(primary: SettlementFocus, secondary: SettlementFocus, anchor: bigint,
  added: bigint): OrdinarySettlementRecord {
  const target = (anchor + 1n) / 2n;
  const assigned = added <= target ? added : (added + 2n * target) / 3n;
  const residue = added <= target ? 0n : (added - target) % 3n;
  return { ...ordinaryFixture, primaryFocus: primary, population: Number(anchor + added),
    secondaryFocus: { focus: secondary, activationPrimaryPopulation: Number(anchor),
      assignedPopulation: Number(assigned), splitRemainder: residue === 0n ? 0 : residue === 1n ? 1 : 2 } };
}

function allocate(settlement: unknown, increment: number): OrdinarySettlementRecord {
  return appliedSettlement(allocatePopulationIncrement({ settlement, increment, fundingConfirmed: true }));
}

describe('Plan03 pure mixed-group accounting stress (not live persistence/funding)', () => {
  it.each(pairs)('$primary + $secondary conserves every mixed/checkpoint prefix at safe boundaries',
    ({ primary, secondary }) => {
      for (const anchor of [0n, 1n, 5n, 4_000_000_000_001n, maximum - 31n, maximum]) {
        const target = (anchor + 1n) / 2n;
        const seeds = new Set([0n, target - 1n, target, target + 1n, target + 2n, maximum - anchor - 23n]);
        for (const seed of seeds) {
          if (seed < 0n || seed > maximum - anchor) continue;
          const initial = history(primary, secondary, anchor, seed);
          const before = JSON.stringify(initial);
          const budget = Number(maximum - anchor - seed < 23n ? maximum - anchor - seed : 23n);
          let grouped = initial;
          let restored: unknown = JSON.parse(before);
          let added = 0;
          for (const requested of [0, 1, 2, 3, 5, 12]) {
            const increment = Math.min(requested, budget - added);
            grouped = allocate(grouped, increment);
            restored = allocate(restored, increment);
            added += increment;
            const expected = history(primary, secondary, anchor, seed + BigInt(added));
            expect(grouped).toEqual(expected);
            expect(restored).toEqual(expected);
            expect(isOrdinarySettlementRecord(restored)).toBe(true);
            const assigned = BigInt(expected.secondaryFocus?.assignedPopulation ?? 0);
            expect(BigInt(grouped.population) - assigned).toBeGreaterThanOrEqual(anchor);
            restored = JSON.parse(JSON.stringify(restored));
          }
          let singles = initial;
          for (let resident = 0; resident < budget; resident += 1) singles = allocate(singles, 1);
          expect(singles).toEqual(grouped);
          expect(allocate(initial, budget)).toEqual(grouped);
          expect(JSON.stringify(initial)).toBe(before);
          expect(Object.isFrozen(initial)).toBe(false);
          expect(Object.isFrozen(initial.secondaryFocus)).toBe(false);
        }
      }
    });

  it.each(pairs)('$primary + $secondary rejects interrupted/corrupt history without repair or mutation',
    ({ primary, secondary }) => {
      const valid = history(primary, secondary, 5n, 10n);
      const allocation = valid.secondaryFocus;
      if (allocation === null) throw new Error('Expected secondary history');
      const corruptions = [
        { ...valid, population: valid.population + 1 },
        { ...valid, secondaryFocus: { ...allocation, assignedPopulation: allocation.assignedPopulation + 1 } },
        { ...valid, secondaryFocus: { ...allocation, activationPrimaryPopulation: 6 } },
        { ...valid, secondaryFocus: { ...allocation, splitRemainder: 2 } },
      ];
      for (const corrupt of corruptions) {
        expect(isOrdinarySettlementRecord(corrupt)).toBe(false);
        for (const increment of [0, 1]) {
          const before = JSON.stringify(corrupt);
          const result = allocatePopulationIncrement({ settlement: corrupt, increment, fundingConfirmed: true });
          expect(result).toEqual({ status: 'rejected', reason: 'invalid_input', settlement: corrupt });
          expect(result.settlement).toBe(corrupt);
          expect(JSON.stringify(corrupt)).toBe(before);
          expect(Object.isFrozen(corrupt)).toBe(false);
          expect(Object.isFrozen(corrupt.secondaryFocus)).toBe(false);
        }
      }
      for (const frozen of [false, true]) {
        const settlement = history(primary, secondary, 0n, maximum);
        if (frozen) {
          Object.freeze(settlement.secondaryFocus);
          Object.freeze(settlement);
        }
        const before = JSON.stringify(settlement);
        for (const fundingConfirmed of [false, true]) {
          const result = allocatePopulationIncrement({ settlement, increment: 1, fundingConfirmed });
          expect(result).toEqual({ status: 'rejected',
            reason: fundingConfirmed ? 'arithmetic_overflow' : 'funding_required', settlement });
          expect(result.settlement).toBe(settlement);
          expect(JSON.stringify(settlement)).toBe(before);
          expect(Object.isFrozen(settlement)).toBe(frozen);
          expect(Object.isFrozen(settlement.secondaryFocus)).toBe(frozen);
        }
      }
    });

  it.each(['surface', 'coastal', 'underwater'] as const)('checks all ordered focus pairs in Venus %s', environment => {
    for (const primaryFocus of focuses) {
      for (const focus of focuses) {
        for (const mineralsStars of [0, 3]) {
          const settlement = { ...secondaryActivationFixture.settlement, planetId: 'venus', environment, primaryFocus };
          const before = JSON.stringify(settlement);
          const result = activateSecondaryFocus({ ...secondaryActivationFixture, settlement, focus, mineralsStars,
            regionSize: populationRegionSize(1, 'venus', settlement.regionId) });
          const reason = environment === 'underwater' && primaryFocus === 'mining' ? 'invalid_input'
            : focus === primaryFocus ? 'same_focus'
              : focus === 'mining' && (environment === 'underwater' || mineralsStars === 0)
                ? 'mining_unavailable' : environment === 'underwater' ? 'underwater_single_focus' : null;
          if (reason === null) expect(result.status).toBe('applied');
          else {
            expect(result).toEqual({ status: 'rejected', reason, settlement });
            expect(result.settlement).toBe(settlement);
          }
          expect(JSON.stringify(settlement)).toBe(before);
          expect(Object.isFrozen(settlement)).toBe(false);
        }
      }
    }
  });
});