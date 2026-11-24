import authored from '../../../../../public/data/colonization/economy.json';
import type { ColonyNaturalGrowthTuning, NaturalGrowthQuery } from '../../models/colonization-natural-growth.model';
import type { OrdinarySettlementRecord } from '../../models/colonization-settlement.model';
import type { OrdinaryTierQuery } from '../../models/colonization-tier.model';

export const tierFixture: OrdinaryTierQuery = {
  population: 100_000, habitabilityStars: 3,
  populationTuning: authored.population, economyTuning: authored.economy,
};

/** Synthetic proposal values only. Not approved gameplay and never startup-loaded. */
export const naturalGrowthFixture: ColonyNaturalGrowthTuning = {
  baseAnnualGrowthRate: 0.01, baseGrowthEase: 0.8, habitabilityEasePerStar: 0.1,
  diminishingExponent: 1.2, growthByFocus: { agriculture: 1, mining: 1, city: 1.5 },
};

export const growthFixture: NaturalGrowthQuery = {
  kind: 'ordinary', population: 100_000, habitabilityStars: 3, primaryFocus: 'agriculture',
  populationTuning: authored.population, growthTuning: naturalGrowthFixture, roleModifier: 1,
};

export const ordinaryFixture: OrdinarySettlementRecord = {
  kind: 'ordinary', id: 'ordinary-test', name: 'Test', planetId: 'mars', population: 100_000,
  regionId: 'test-region', environment: 'surface', primaryFocus: 'agriculture',
  foundedYear: 1, secondaryFocus: null,
};

/** Hostile descriptor fixtures must reject without executing the getter. */
export function withHostileProperty(source: object, key: string, accessor: boolean): object {
  const result = { ...source };
  Object.defineProperty(result, key, accessor
    ? { enumerable: true, get: (): never => { throw new Error('Getter must not execute'); } }
    : { enumerable: false, value: 1 });
  return result;
}