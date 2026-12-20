import { isConsumptionPreparationFailure } from './colonization-consumption-result.validation';
import { hasContractKeys, isContractObject } from './colonization-contract-validation';
import type { PlanetEconomyFailure, PlanetEconomyResult } from './colonization-economy-query.model';
import { isColonyResourceAmounts, isPlanetEconomySnapshot } from './colonization-economy.validation';
import { isProductionPreparationFailure } from './colonization-production-result.validation';
import { divideEconomyAmounts, subtractEconomyAmounts, withEconomyArithmetic } from './colonization-economy-arithmetic';
import type { PlanetEconomySnapshot } from './colonization-economy.model';

function hasDerivedSnapshotValues(snapshot: PlanetEconomySnapshot): boolean {
  return withEconomyArithmetic(() => (['food', 'minerals', 'components'] as const).every(resource => {
    const production = snapshot.annualProduction[resource];
    const need = snapshot.annualConsumption[resource];
    return snapshot.annualSurplus[resource] === subtractEconomyAmounts(production, need)
      && snapshot.productionCoverage[resource] === (need === 0 ? null : divideEconomyAmounts(production, need));
  })) === true;
}

/** Production owns capacity and size-authority gates; never maintain a divergent economy gate list. */
export function isPlanetEconomyFailure(value: unknown): value is PlanetEconomyFailure {
  return isProductionPreparationFailure(value) || isConsumptionPreparationFailure(value);
}

export function isPlanetEconomyResult(value: unknown): value is PlanetEconomyResult {
  return isPlanetEconomyFailure(value) || (isContractObject(value)
    && hasContractKeys(value, ['status', 'snapshot', 'reserveStock', 'isolatedOutpostImports'])
    && value['status'] === 'ready' && isPlanetEconomySnapshot(value['snapshot'])
    && hasDerivedSnapshotValues(value['snapshot'])
    && isColonyResourceAmounts(value['reserveStock']) && isColonyResourceAmounts(value['isolatedOutpostImports'])
    && value['isolatedOutpostImports'].minerals === 0);
}