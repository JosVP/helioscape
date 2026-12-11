import { describe, expect, it } from 'vitest';
import authored from '../../../../../public/data/colonization/economy.json';
import { getOrdinarySettlementTier, getOrdinarySoftCapacity, getSettlementTier } from './colonization-tier';
import { ceilPopulationThreshold } from './colonization-population-math';
import { authoredPopulationTuning, ordinaryFixture, populationRegionSize, tierFixture } from './colonization-population-test-fixtures';

describe('prepared ordinary v6 tier kernel', () => {
  const transitions = [
    ['established', 'pioneer'], ['developed', 'established'], ['highly_developed', 'developed'],
  ] as const;
  for (const multiplier of [0.7, 1, 1.5]) {
    for (const stars of [1, 2, 3, 4, 5]) {
      for (const [tier, previous] of transitions) {
        it(`${stars} stars / ${multiplier} size / ${tier}: below, exact and above`, () => {
          const threshold = ceilPopulationThreshold(stars, authoredPopulationTuning.softCapacityPerHabitabilityStar,
            authoredPopulationTuning.tierThresholds[tier], multiplier);
          if (threshold === null) throw new Error('Invalid synthetic threshold');
          for (const offset of [-1, 0, 1]) {
            expect(getOrdinarySettlementTier({ ...tierFixture, habitabilityStars: stars,
              regionSize: populationRegionSize(multiplier), population: threshold + offset }))
              .toMatchObject({ status: 'ready', tier: offset < 0 ? previous : tier,
                softCapacity: authoredPopulationTuning.softCapacityPerHabitabilityStar * multiplier * stars });
          }
        });
      }
    }
  }
  for (const stars of [1, 2, 3, 4, 5]) {
    for (const [tier, previous] of transitions) {
      for (const offset of [-1, 0, 1]) {
        it(`${stars} stars / ${tier} threshold ${offset}`, () => {
          const capacity = stars * authored.population.softCapacityPerHabitabilityStar;
          const threshold = Math.ceil(capacity * authored.population.tierThresholds[tier]);
          const expected = offset < 0 ? previous : tier;
          expect(getOrdinarySettlementTier({ ...tierFixture, habitabilityStars: stars,
            population: threshold + offset })).toEqual({ status: 'ready', tier: expected,
            softCapacity: capacity, capacityFactors: { habitabilityStars: stars,
              perStarCapacity: 750_000, sizeMultiplier: 1 }, outputModifier: authored.economy.tierModifiers[expected] });
        });
      }
    }
  }

  it('has no hard cap, investment gate, secondary permission or culture event', () => {
    const input = { ...tierFixture, population: Number.MAX_SAFE_INTEGER };
    const before = structuredClone(input);
    const result = getOrdinarySettlementTier(input);
    expect(result).toEqual({ status: 'ready', tier: 'highly_developed',
      softCapacity: 2_250_000, capacityFactors: { habitabilityStars: 3, perStarCapacity: 750_000, sizeMultiplier: 1 },
      outputModifier: authored.economy.tierModifiers.highly_developed });
    expect(input).toEqual(before);
    expect(getOrdinarySettlementTier({ ...input, completedInvestments: 0 }).status).toBe('rejected');
  });

  it('reads supplied authored thresholds, capacity and output table, not constants', () => {
    expect(getOrdinarySettlementTier({ ...tierFixture, population: 50, habitabilityStars: 1,
      populationTuning: { softCapacityPerHabitabilityStar: 100,
        regionSize: { relationship: 'square-root', minimumMultiplier: 0.7, maximumMultiplier: 1.5 },
        tierThresholds: { established: 0.2, developed: 0.5, highly_developed: 0.9 } },
      economyTuning: { ...authored.economy,
        tierModifiers: { pioneer: 2, established: 3, developed: 4, highly_developed: 5 } },
    })).toEqual({ status: 'ready', tier: 'developed', softCapacity: 100, outputModifier: 4,
      capacityFactors: { habitabilityStars: 1, perStarCapacity: 100, sizeMultiplier: 1 } });
  });

  it('gates zero stars without tier/cap/permissions even for huge populations', () => {
    for (const population of [0, 1, Number.MAX_SAFE_INTEGER]) {
      expect(getOrdinarySettlementTier({ ...tierFixture, population, habitabilityStars: 0 }))
        .toEqual({ status: 'approval_required', reason: 'zero_star_size_policy' });
    }
  });

  it('record adapter derives tier independently of environment/secondary facts', () => {
    expect(getSettlementTier({ ...tierFixture, settlement: ordinaryFixture, population: undefined }).status)
      .toBe('rejected'); // Numeric and record contracts cannot be mixed.
    const query = { settlement: ordinaryFixture, habitabilityStars: 3,
      regionSize: populationRegionSize(1, 'mars', ordinaryFixture.regionId),
      populationTuning: authoredPopulationTuning, economyTuning: authored.economy };
    expect(getSettlementTier(query)).toEqual(getOrdinarySettlementTier(tierFixture));
    expect(getSettlementTier({ settlement: ordinaryFixture, habitabilityStars: 3, regionSize: query.regionSize }))
      .toEqual({ status: 'approval_required', reason: 'population_tuning' });
    for (const primaryFocus of ['agriculture', 'mining', 'city']) {
      expect(getSettlementTier({ ...query, settlement: { ...ordinaryFixture, primaryFocus } }))
        .toEqual(getOrdinarySettlementTier(tierFixture));
    }
    expect(getSettlementTier({ ...query, regionSize: populationRegionSize(1, 'mars', 'foreign') }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(getSettlementTier({ ...query, regionSize: populationRegionSize(1, 'venus', ordinaryFixture.regionId) }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('cloud is explicitly gated, special records cannot gain ordinary tier', () => {
    const cloud = { kind: 'cloud', id: 'cloud-test', name: 'Test', planetId: 'venus',
      population: 9_000_000, siteId: 'site-test', primaryFocus: 'city', foundedYear: 1 };
    expect(getSettlementTier({ settlement: cloud, habitabilityStars: 3,
      regionSize: populationRegionSize(1, 'venus'),
      populationTuning: authoredPopulationTuning, economyTuning: authored.economy }))
      .toEqual({ status: 'approval_required', reason: 'cloud_development' });
    for (const kind of ['terminator', 'outpost']) {
      expect(getSettlementTier({ settlement: { ...ordinaryFixture, kind }, habitabilityStars: 3 }).status)
        .toBe('rejected');
    }
  });

  it('checks overflow/fractional capacity and inclusive integer rounding', () => {
    const tuning = { ...authoredPopulationTuning, softCapacityPerHabitabilityStar: Number.MAX_SAFE_INTEGER };
    expect(getOrdinarySettlementTier({ ...tierFixture, populationTuning: tuning })).toEqual({
      status: 'rejected', reason: 'arithmetic_overflow' });
    const capacityQuery = { planetId: tierFixture.planetId, regionId: tierFixture.regionId,
      regionSize: tierFixture.regionSize, populationTuning: authoredPopulationTuning };
    expect(getOrdinarySoftCapacity({ ...capacityQuery, habitabilityStars: 0 })).toBeNull();
    expect(getOrdinarySoftCapacity({ ...capacityQuery, habitabilityStars: 6 })).toBeNull();
    expect(getOrdinarySoftCapacity({ ...capacityQuery, habitabilityStars: 1,
      populationTuning: { ...tuning, softCapacityPerHabitabilityStar: 0.5 } })).toBe(0.5);
    const fractionalThreshold = { ...authoredPopulationTuning, softCapacityPerHabitabilityStar: 101 };
    expect(getOrdinarySettlementTier({ ...tierFixture, habitabilityStars: 1, population: 15,
      populationTuning: fractionalThreshold })).toMatchObject({ tier: 'pioneer' });
    expect(getOrdinarySettlementTier({ ...tierFixture, habitabilityStars: 1, population: 16,
      populationTuning: fractionalThreshold })).toMatchObject({ tier: 'established' });
  });
});