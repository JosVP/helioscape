import type {
  ColonizationFoundingSupportTuning, FirstYearSupportCostQuery, FirstYearSupportOffsetQuery,
} from './colonization-support.model';
import { isColonyResourceAmounts } from './colonization-economy.validation';
import { isColonizationImportConversionTuning } from './colonization-imports.validation';
import { isSettlementTier } from './colonization-settlement.validation';
import {
  hasContractKeys, isContractObject, isPopulationCount, isPositiveQuantity,
} from './colonization-contract-validation';

const SUPPORT_TIERS = ['pioneer', 'established', 'developed', 'highly_developed'] as const;

export function isColonizationFoundingSupportTuning(
  value: unknown,
): value is ColonizationFoundingSupportTuning {
  if (!isContractObject(value)) return false;
  const tonnes = value['firstYearTonnesPerResident'];
  const multipliers = value['tierCostMultipliers'];
  if (!hasContractKeys(value, ['firstYearTonnesPerResident', 'tierCostMultipliers'])
    || !isColonyResourceAmounts(tonnes)
    || !isContractObject(multipliers)
    || !hasContractKeys(multipliers, SUPPORT_TIERS)) return false;
  return Object.values(tonnes).every(amount => isPositiveQuantity(amount))
    && SUPPORT_TIERS.every(tier => isPositiveQuantity(multipliers[tier]));
}

export function isFirstYearSupportOffsetQuery(value: unknown): value is FirstYearSupportOffsetQuery {
  return isContractObject(value)
    && hasContractKeys(value, ['source', 'residentCount', 'arrivalYear', 'annualSettlementYear'])
    && isCohortSource(value['source'])
    && isPopulationCount(value['residentCount']) && value['residentCount'] > 0
    && isArrivalYear(value['arrivalYear'])
    && isSafeYear(value['annualSettlementYear']);
}

export function isFirstYearSupportCostQuery(value: unknown): value is FirstYearSupportCostQuery {
  return isContractObject(value)
    && hasContractKeys(value, ['residentCount', 'settlementTier', 'supportTuning',
      'importConversions', 'fusionDrivesUnlocked'])
    && isPopulationCount(value['residentCount']) && value['residentCount'] > 0
    && isSettlementTier(value['settlementTier'])
    && isColonizationFoundingSupportTuning(value['supportTuning'])
    && isColonizationImportConversionTuning(value['importConversions'])
    && typeof value['fusionDrivesUnlocked'] === 'boolean';
}

function isCohortSource(value: unknown): value is FirstYearSupportOffsetQuery['source'] {
  return value === 'founding' || value === 'settler_arrival'
    || value === 'population_investment' || value === 'natural_birth';
}

function isSafeYear(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value);
}

function isArrivalYear(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    && Math.ceil(value) < Number.MAX_SAFE_INTEGER;
}
