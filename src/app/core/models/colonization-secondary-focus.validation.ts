import { hasContractKeys, isContractObject, isPopulationCount } from './colonization-contract-validation';
import { isRegionalOrCloudSettlementRecord, isSettlementFocus } from './colonization-settlement.validation';
import { hasValidTierConfiguration, isHabitabilityStarCount } from './colonization-tier.validation';
import type { PopulationIncrementQuery, SecondaryFocusActivationQuery } from './colonization-secondary-focus.model';
import { isPreparedRegionSizeRead } from './colonization-region-size-read.validation';

function hasValidFundingConfirmation(value: Record<string, unknown>): boolean {
  return !Object.hasOwn(value, 'fundingConfirmed') || typeof value['fundingConfirmed'] === 'boolean';
}

export function isSecondaryFocusActivationQuery(value: unknown): value is SecondaryFocusActivationQuery {
  return isContractObject(value) && hasContractKeys(value,
    ['settlement', 'habitabilityStars', 'regionSize', 'focus', 'mineralsStars'],
    ['populationTuning', 'economyTuning', 'fundingConfirmed'])
    && isRegionalOrCloudSettlementRecord(value['settlement'])
    && isPreparedRegionSizeRead(value['regionSize'])
    && value['regionSize'].read.planetId === value['settlement'].planetId
    && (value['settlement'].kind === 'cloud' || value['regionSize'].read.regionId === value['settlement'].regionId)
    && isSettlementFocus(value['focus']) && isHabitabilityStarCount(value['mineralsStars'])
    && hasValidTierConfiguration(value) && hasValidFundingConfirmation(value);
}

export function isPopulationIncrementQuery(value: unknown): value is PopulationIncrementQuery {
  return isContractObject(value) && hasContractKeys(value, ['settlement', 'increment'], ['fundingConfirmed'])
    && isRegionalOrCloudSettlementRecord(value['settlement']) && isPopulationCount(value['increment'])
    && hasValidFundingConfirmation(value);
}