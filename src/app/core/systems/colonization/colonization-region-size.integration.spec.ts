import { describe, expect, it } from 'vitest';
import events from '../../../../../public/data/culture-events/colonization-mars.json';
import type { CultureEvent } from '../../models/culture-event.model';
import { getPlanetEconomy } from './colonization-economy-snapshot';
import { proposeHighlyDevelopedOccurrences } from './colonization-highly-developed';
import { resolveOrdinaryPopulationCapacity } from './colonization-population-capacity';
import { getSettlementProduction } from './colonization-production';
import { catalogSizeCase, sizeEconomyQuery, sizeProductionQuery,
  sizeTierQuery } from './colonization-region-size-integration-test-fixtures';
import { getSecondaryFocusEligibility } from './colonization-secondary-focus';
import { getSettlementTier } from './colonization-tier';
import { authoredPopulationTuning } from './colonization-population-test-fixtures';

const template = events.find(event => event.trigger.milestoneId === 'highly_developed') as CultureEvent;
if (!template) throw new Error('Missing canonical Mars Highly Developed template');
const empty = { years: {}, queue: [] };
const focuses = ['agriculture', 'mining', 'city'] as const;
const resources = ['food', 'minerals', 'components'] as const;
const baseRates = [1.2, 3, 0.3];
const tiers = ['pioneer', 'established', 'developed', 'highly_developed'] as const;
const modifiers = [0.6, 0.8, 1, 1.2];

describe('E2 canonical catalog area through ordinary annual consumers', () => {
  it.each(focuses)('small/median/large/clamped %s scales capacity, never per-resident output', focus => {
    const resource = resources[focuses.indexOf(focus)];
    const rate = baseRates[focuses.indexOf(focus)];
    for (const widths of [[1, 4, 9], [1, 4, 16]]) {
      let previous: ReturnType<typeof getSettlementProduction> | undefined;
      for (const index of [0, 1, 2]) {
        const source = catalogSizeCase(index, 4_000_000, focus, 'mars', widths);
        expect(source.regionSize.read).toMatchObject({ status: 'ready',
          category: ['small', 'medium', 'large'][index] });
        if (source.regionSize.read.status !== 'ready') throw new Error('Expected complete catalog');
        expect(source.regionSize.read.steradians).toBeCloseTo(source.expectedArea, 14);
        expect(source.regionSize.read.multiplier).toBeCloseTo(source.expectedMultiplier, 14);
        const capacity = resolveOrdinaryPopulationCapacity({ planetId: 'mars',
          regionId: source.settlement.regionId, regionSize: source.regionSize,
          habitabilityStars: 3, populationTuning: sizeTierQuery(source).populationTuning });
        expect(capacity).toMatchObject({ status: 'ready' });
        if (capacity.status !== 'ready') throw new Error('Expected scaled capacity');
        expect(capacity.softCapacity).toBeCloseTo(source.expectedCapacity, 7);
        const output = getSettlementProduction(sizeProductionQuery(source));
        expect(output).toMatchObject({ status: 'ready', tier: 'highly_developed',
          primaryAnnualProduction: { [resource]: 4_000_000 * rate * 1.2 } });
        if (previous) expect(output).toEqual(previous);
        previous = output;
      }
    }
  });

  it.each(['agriculture', 'mining'] as const)('%s matching stars change role output, not scale', focus => {
    for (const index of [0, 1, 2]) {
      const source = catalogSizeCase(index, 4_000_000, focus);
      const resource = focus === 'agriculture' ? 'food' : 'minerals';
      const baseRate = focus === 'agriculture' ? 1.2 : 3;
      for (const [stars, starModifier] of [[1, 0.4], [5, 1.6]]) {
        const characteristics = focus === 'agriculture' ? { ...source.characteristics, fertilityStars: stars }
          : { ...source.characteristics, authoredMineralsStars: stars, effectiveMineralsStars: stars };
        const changed = { ...source, characteristics };
        expect(getSettlementTier(sizeTierQuery(changed))).toMatchObject({ status: 'ready' });
        const tier = getSettlementTier(sizeTierQuery(changed));
        if (tier.status !== 'ready') throw new Error('Expected focus-neutral capacity');
        expect(tier.softCapacity).toBeCloseTo(source.expectedCapacity, 7);
        const result = getSettlementProduction(sizeProductionQuery(changed));
        if (result.status !== 'ready') throw new Error('Expected matching-role output');
        expect(result.annualProduction[resource]).toBeCloseTo(4_000_000 * baseRate * starModifier * 1.2, 6);
      }
    }
  });

  // Manual decimal-factor ceilings: 3 × perStar × size × 0.15/0.4/0.75.
  // Fractional perStar deliberately distinguishes original factors from rounded capacity.
  it.each([
    { perStar: 750_000, thresholds: [[236_250, 630_000, 1_181_250],
      [337_500, 900_000, 1_687_500], [506_250, 1_350_000, 2_531_250]] },
    { perStar: 750_000.1, thresholds: [[236_251, 630_001, 1_181_251],
      [337_501, 900_001, 1_687_501], [506_251, 1_350_001, 2_531_251]] },
  ])('exact 15/40/75% consumer parity with per-star $perStar', ({ perStar, thresholds }) => {
    for (const index of [0, 1, 2]) {
      const base = catalogSizeCase(index);
      expect(base.regionSize.read).toMatchObject({ multiplier: [0.7, 1, 1.5][index] });
      for (const rank of [1, 2, 3]) {
        const threshold = thresholds[index][rank - 1];
        for (const population of [threshold - 1, threshold, threshold + 1]) {
          const source = { ...base, settlement: { ...base.settlement, population } };
          const populationTuning = { ...authoredPopulationTuning,
            softCapacityPerHabitabilityStar: perStar };
          const tierIndex = population < threshold ? rank - 1 : rank;
          expect(getSettlementTier({ ...sizeTierQuery(source), populationTuning }))
            .toMatchObject({ status: 'ready', tier: tiers[tierIndex], outputModifier: modifiers[tierIndex] });
          const query = { ...sizeEconomyQuery(source), populationTuning };
          const result = getPlanetEconomy(query);
          if (result.status !== 'ready') throw new Error('Expected annual consumer readiness');
          expect(result.snapshot.annualProduction.food).toBeCloseTo(population * 1.2 * modifiers[tierIndex], 6);
          expect(result.snapshot.annualConsumption.food).toBe(Math.ceil(population * 0.4));
          expect(getSecondaryFocusEligibility({ ...sizeTierQuery(source), populationTuning,
            focus: 'city', mineralsStars: 3, fundingConfirmed: true }))
            .toEqual(tierIndex >= 2 ? { status: 'eligible' } : { status: 'rejected', reason: 'tier_required' });
          const observation = proposeHighlyDevelopedOccurrences(query, empty, template);
          expect(observation?.queue).toHaveLength(tierIndex === 3 ? 1 : 0);
          if (tierIndex === 3) {
            expect(observation?.years).toEqual({ [source.settlement.id]: 2050 });
            if (!observation) throw new Error('Expected first observation');
            const downgraded = { ...query, year: 2051, settlements: query.settlements.map(row => ({ ...row,
              settlement: { ...row.settlement, population: 1 } })) };
            expect(proposeHighlyDevelopedOccurrences(downgraded, observation, template)).toEqual(observation);
            expect(proposeHighlyDevelopedOccurrences({ ...query, year: 2100 }, observation, template)).toEqual(observation);
          }
        }
      }
    }
  });

  it('catalog median preserves original factors when rounded capacity would promote one resident early', () => {
    const base = catalogSizeCase(1);
    // 3 × 0.4444444444444445 × 0.75 × 1 = 1.000000000000000125; ceiling is 2.
    const populationTuning = { ...authoredPopulationTuning,
      softCapacityPerHabitabilityStar: 0.4444444444444445 };
    for (const population of [1, 2, 3]) {
      const source = { ...base, settlement: { ...base.settlement, population } };
      const tier = getSettlementTier({ ...sizeTierQuery(source), populationTuning });
      expect(tier).toMatchObject({ status: 'ready', tier: population === 1 ? 'developed' : 'highly_developed' });
      if (tier.status !== 'ready') throw new Error('Expected fractional capacity');
      expect(Math.ceil(tier.softCapacity * 0.75)).toBe(1);
      const query = { ...sizeEconomyQuery(source), populationTuning };
      expect(getPlanetEconomy(query)).toMatchObject({ status: 'ready', snapshot: {
        annualProduction: { food: population === 1 ? 1.2 : population * 1.2 * 1.2 } } });
      expect(proposeHighlyDevelopedOccurrences(query, empty, template)?.queue).toHaveLength(population === 1 ? 0 : 1);
    }
  });

  it('unsafe resident counts reject across consumers before any approval gates', () => {
    const source = catalogSizeCase(0);
    for (const population of [0.5, Number.MAX_SAFE_INTEGER + 1, Infinity]) {
      const invalid = { ...source, settlement: { ...source.settlement, population } };
      expect(getSettlementTier(sizeTierQuery(invalid))).toEqual({ status: 'rejected', reason: 'invalid_input' });
      expect(getPlanetEconomy(sizeEconomyQuery(invalid))).toEqual({ status: 'rejected', reason: 'invalid_input' });
      expect(proposeHighlyDevelopedOccurrences(sizeEconomyQuery(invalid), empty, template)).toBeNull();
    }
  });
});