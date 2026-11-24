import type { OutpostConsumptionQuery, OutpostImportRates, PopulationConsumptionQuery,
  SettlementConsumptionQuery } from './colonization-consumption.model';
import { hasContractKeys, isContractObject, isFiniteQuantity, isPopulationCount } from './colonization-contract-validation';
import { isColonyEconomyTuning } from './colonization-economy.validation';
import { isRegionalOrCloudSettlementRecord } from './colonization-settlement.validation';
import { isResearchOutpostRecord } from './colonization-site.validation';

function validEconomy(value: Record<string, unknown>): boolean {
  return !Object.hasOwn(value, 'economyTuning') || value['economyTuning'] === null
    || isColonyEconomyTuning(value['economyTuning']);
}

export function isPopulationConsumptionQuery(value: unknown): value is PopulationConsumptionQuery {
  return isContractObject(value) && hasContractKeys(value, ['population'], ['economyTuning'])
    && isPopulationCount(value['population']) && validEconomy(value);
}

export function isSettlementConsumptionQuery(value: unknown): value is SettlementConsumptionQuery {
  return isContractObject(value) && hasContractKeys(value, ['settlement'], ['economyTuning'])
    && isRegionalOrCloudSettlementRecord(value['settlement']) && validEconomy(value);
}

export function isOutpostImportRates(value: unknown): value is OutpostImportRates {
  return isContractObject(value) && hasContractKeys(value, ['food', 'components'])
    && isFiniteQuantity(value['food']) && isFiniteQuantity(value['components']);
}

export function isOutpostConsumptionQuery(value: unknown): value is OutpostConsumptionQuery {
  return isContractObject(value) && hasContractKeys(value, ['outpost'], ['importRates'])
    && isResearchOutpostRecord(value['outpost'])
    && (!Object.hasOwn(value, 'importRates') || value['importRates'] === null
      || isOutpostImportRates(value['importRates']));
}