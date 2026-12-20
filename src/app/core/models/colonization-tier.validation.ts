import { hasContractKeys, isContractObject, isPopulationCount } from './colonization-contract-validation';
import { isColonyEconomyTuning, isColonyPopulationTuning } from './colonization-economy.validation';
import { isRegionalOrCloudSettlementRecord } from './colonization-settlement.validation';
import { hasValidOrdinarySizeFacts } from './colonization-population-capacity.validation';
import { isPreparedRegionSizeRead } from './colonization-region-size-read.validation';
import type { CloudSettlementTierQuery, OrdinaryTierQuery, SettlementTierQuery } from './colonization-tier.model';
import { isCloudSettlementPopulationConfig } from './colonization-cloud-population.validation';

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

export function isOrdinaryTierQuery(value: unknown): value is OrdinaryTierQuery {
  return isContractObject(value) && hasContractKeys(value,
    ['population', 'habitabilityStars', 'planetId', 'regionId', 'regionSize'],
    ['populationTuning', 'economyTuning']) && isPopulationCount(value['population'])
    && hasValidTierConfiguration(value) && hasValidOrdinarySizeFacts(value);
}

export function isSettlementTierQuery(value: unknown): value is SettlementTierQuery {
  return isContractObject(value) && hasContractKeys(value, ['settlement', 'habitabilityStars', 'regionSize'],
    ['populationTuning', 'economyTuning']) && isRegionalOrCloudSettlementRecord(value['settlement'])
    && hasValidTierConfiguration(value) && isPreparedRegionSizeRead(value['regionSize'])
    && value['regionSize'].read.planetId === value['settlement'].planetId
    && (value['settlement'].kind === 'cloud'
      || value['regionSize'].read.regionId === value['settlement'].regionId);
}

export function isCloudSettlementTierQuery(value: unknown): value is CloudSettlementTierQuery {
  return isContractObject(value) && hasContractKeys(value, ['population', 'populationConfig'])
    && isPopulationCount(value['population'])
    && isCloudSettlementPopulationConfig(value['populationConfig'])
    && value['population'] <= value['populationConfig'].hardCapacity;
}