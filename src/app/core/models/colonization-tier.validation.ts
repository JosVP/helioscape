import { hasContractKeys, isContractObject, isPopulationCount } from './colonization-contract-validation';
import { isColonyEconomyTuning, isColonyPopulationTuning } from './colonization-economy.validation';
import { isRegionalOrCloudSettlementRecord } from './colonization-settlement.validation';
import type { OrdinaryTierQuery, SettlementTierQuery } from './colonization-tier.model';

export function isHabitabilityStarCount(value: unknown): value is number {
  return isPopulationCount(value) && value <= 5;
}

/** Absent approval-dependent configuration is valid; malformed supplied data is not. */
export function hasValidTierConfiguration(value: Record<string, unknown>): boolean {
  return isHabitabilityStarCount(value['habitabilityStars'])
    && (!Object.hasOwn(value, 'populationTuning') || value['populationTuning'] === null
      || isColonyPopulationTuning(value['populationTuning']))
    && (!Object.hasOwn(value, 'economyTuning') || value['economyTuning'] === null
      || isColonyEconomyTuning(value['economyTuning']));
}

const configurationKeys = ['habitabilityStars', 'populationTuning', 'economyTuning'];

export function isOrdinaryTierQuery(value: unknown): value is OrdinaryTierQuery {
  return isContractObject(value) && hasContractKeys(value, ['population', 'habitabilityStars'],
    ['populationTuning', 'economyTuning']) && isPopulationCount(value['population'])
    && hasValidTierConfiguration(value);
}

export function isSettlementTierQuery(value: unknown): value is SettlementTierQuery {
  return isContractObject(value) && hasContractKeys(value, ['settlement', configurationKeys[0]],
    configurationKeys.slice(1)) && isRegionalOrCloudSettlementRecord(value['settlement'])
    && hasValidTierConfiguration(value);
}