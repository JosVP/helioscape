import type { OrdinarySettlementRecord, CloudSettlementRecord } from '../../models/colonization-settlement.model';
import type { SecondaryFocusActivationQuery, SecondaryFocusMutationResult } from '../../models/colonization-secondary-focus.model';
import { ordinaryFixture, populationRegionSize, tierFixture } from './colonization-population-test-fixtures';
import { activateSecondaryFocus, allocatePopulationIncrement } from './colonization-secondary-focus';

export const secondaryActivationFixture = {
  settlement: { ...ordinaryFixture, population: 900_000 }, focus: 'city', mineralsStars: 3,
  habitabilityStars: 3, populationTuning: tierFixture.populationTuning,
  regionSize: populationRegionSize(1, ordinaryFixture.planetId, ordinaryFixture.regionId),
  economyTuning: tierFixture.economyTuning, fundingConfirmed: true,
} satisfies SecondaryFocusActivationQuery;

export const secondaryCloudFixture: CloudSettlementRecord = {
  kind: 'cloud', id: 'cloud-test', name: 'Cloud', planetId: 'venus', siteId: 'cloud-site',
  population: 900_000, primaryFocus: 'agriculture', foundedYear: 1,
  progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
};

export function appliedSettlement(result: SecondaryFocusMutationResult): OrdinarySettlementRecord {
  if (result.status !== 'applied') throw new Error(`Unexpected rejection: ${result.reason}`);
  return result.settlement;
}

export function activatedSettlement(): OrdinarySettlementRecord {
  return appliedSettlement(activateSecondaryFocus(secondaryActivationFixture));
}

export function addResidents(settlement: OrdinarySettlementRecord, increment: number): OrdinarySettlementRecord {
  return appliedSettlement(allocatePopulationIncrement({ settlement, increment, fundingConfirmed: true }));
}

/** Exact synthetic prepared history, not a runtime factory or founding/landing permission. */
export function secondaryHistory(primaryAtActivation: number, increment = 0): OrdinarySettlementRecord {
  const target = (BigInt(primaryAtActivation) + 1n) / 2n;
  const added = BigInt(increment);
  const fill = added < target ? added : target;
  const leftover = added - fill;
  const remainder = Number(leftover % 3n);
  return { ...ordinaryFixture, population: primaryAtActivation + increment,
    secondaryFocus: { focus: 'city', activationPrimaryPopulation: primaryAtActivation,
      assignedPopulation: Number(fill + leftover / 3n),
      splitRemainder: remainder === 0 ? 0 : remainder === 1 ? 1 : 2 } };
}