import type { ColonizationPopulationCostQuery } from './colonization-population-cost.model';
import { isColonyResourceAmounts } from './colonization-economy.validation';
import { isColonizationFoundingSupportTuning } from './colonization-support.validation';
import { isColonizationImportConversionTuning } from './colonization-imports.validation';
import { isSettlementTier } from './colonization-settlement.validation';
import {
  hasContractKeys, isContractObject, isPopulationCount,
} from './colonization-contract-validation';

export function isColonizationPopulationCostQuery(
  value: unknown,
): value is ColonizationPopulationCostQuery {
  if (!isContractObject(value) || !hasContractKeys(value, ['kind', 'residentCount',
    'settlementTier', 'localReserves', 'supportTuning', 'importConversions', 'fusionDrivesUnlocked'])) {
    return false;
  }
  const reserves = value['localReserves'];
  return (value['kind'] === 'population_investment' || value['kind'] === 'secondary_activation')
    && isPopulationCount(value['residentCount']) && value['residentCount'] > 0
    && isSettlementTier(value['settlementTier'])
    && isColonyResourceAmounts(reserves)
    && Object.values(reserves).every(amount => Number.isSafeInteger(amount) && amount >= 0)
    && isColonizationFoundingSupportTuning(value['supportTuning'])
    && isColonizationImportConversionTuning(value['importConversions'])
    && typeof value['fusionDrivesUnlocked'] === 'boolean';
}
