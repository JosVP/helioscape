import type {
  CivilizationCondition, CivilizationProfileDefinition, CivilizationProfileId,
  ColonizationMilestoneHistory, NullableMilestoneAchievement,
} from './colonization-milestone.model';
import {
  hasContractKeys, isContractArray, isContractObject, isFiniteQuantity,
  isPopulationCount, isPositiveQuantity,
} from './colonization-contract-validation';
import { isSettlementTier } from './colonization-settlement.validation';

export function isCivilizationProfileId(value: unknown): value is CivilizationProfileId {
  return value === 'mars' || value === 'venus_spun' || value === 'venus_unspun';
}

export function isNullableMilestoneAchievement(value: unknown): value is NullableMilestoneAchievement {
  return value === null || (isContractObject(value) && hasContractKeys(value, ['year', 'profileId'])
    && isFiniteQuantity(value['year']) && isCivilizationProfileId(value['profileId']));
}

export function isColonizationMilestoneHistory(value: unknown): value is ColonizationMilestoneHistory {
  return isContractObject(value)
    && hasContractKeys(value, [
      'civilizationAchievement', 'terraformingCompletionAchievement', 'highlyDevelopedSettlementYears',
    ])
    && isNullableMilestoneAchievement(value['civilizationAchievement'])
    && isNullableMilestoneAchievement(value['terraformingCompletionAchievement'])
    && isContractObject(value['highlyDevelopedSettlementYears'])
    && Object.entries(value['highlyDevelopedSettlementYears'])
      .every(([settlementId, year]) => settlementId.trim().length > 0 && isFiniteQuantity(year));
}

export function isCivilizationCondition(value: unknown): value is CivilizationCondition {
  if (!isContractObject(value)) return false;
  switch (value['kind']) {
    case 'colonization_unlocked': return hasContractKeys(value, ['kind']);
    case 'venus_profile': return hasContractKeys(value, ['kind', 'state'])
      && (value['state'] === 'spun' || value['state'] === 'unspun');
    case 'production_coverage':
      return hasContractKeys(value, ['kind', 'resource', 'minimumRatio'])
        && typeof value['resource'] === 'string'
        && ['food', 'minerals', 'components'].includes(value['resource'])
        && isPositiveQuantity(value['minimumRatio']);
    case 'environment_diversity': {
      const environments = value['environments'];
      const minimum = value['minimumDistinct'];
      return hasContractKeys(value, ['kind', 'environments', 'minimumDistinct'])
        && isContractArray(environments) && environments.length > 0
        && environments.every((environment: unknown) => typeof environment === 'string'
          && ['surface', 'coastal', 'underwater', 'cloud', 'terminator'].includes(environment))
        && new Set(environments).size === environments.length
        && isPopulationCount(minimum) && minimum > 0 && minimum <= environments.length;
    }
    case 'ordinary_development':
      return hasContractKeys(value, ['kind', 'environment', 'minimumTier'])
        && (value['environment'] === 'surface' || value['environment'] === 'coastal'
          || value['environment'] === 'underwater') && isSettlementTier(value['minimumTier']);
    case 'non_cloud_development':
      return hasContractKeys(value, ['kind', 'environment', 'minimumTier', 'terminatorMinimumPopulation'])
        && (value['environment'] === 'surface' || value['environment'] === 'coastal'
          || value['environment'] === 'underwater') && isSettlementTier(value['minimumTier'])
        && isPopulationCount(value['terminatorMinimumPopulation'])
        && value['terminatorMinimumPopulation'] > 0;
    default: return false;
  }
}

export function isCivilizationProfileDefinition(value: unknown): value is CivilizationProfileDefinition {
  if (!isContractObject(value) || !hasContractKeys(value, ['id', 'planetId', 'populationTarget', 'conditions'])
    || !isCivilizationProfileId(value['id']) || !isPopulationCount(value['populationTarget'])
    || value['populationTarget'] === 0) return false;
  if (value['planetId'] !== (value['id'] === 'mars' ? 'mars' : 'venus')) return false;
  const conditions = value['conditions'];
  return isContractArray(conditions) && conditions.length > 0 && conditions.every(isCivilizationCondition);
}