import { isOutpostConsumptionQuery } from './colonization-consumption.validation';
import { hasContractKeys, isContractObject, isFiniteQuantity } from './colonization-contract-validation';
import { hasCoherentPlanetEconomyFacts, isEconomyDataArray } from './colonization-economy-query-helpers';
import type { PlanetEconomyQuery, PlanetEconomySettlementRow } from './colonization-economy-query.model';
import { isColonyEconomyTuning, isColonyPopulationTuning, isColonyResourceAmounts } from './colonization-economy.validation';
import { isSettlementProductionQuery } from './colonization-production.validation';
import { isCloudSettlementPopulationConfig } from './colonization-cloud-population.validation';
import { isCloudSettlementRecord } from './colonization-settlement.validation';

export function isPlanetEconomySettlementRow(value: unknown): value is PlanetEconomySettlementRow {
  return isContractObject(value) && hasContractKeys(value, ['settlement', 'characteristics', 'regionSize'])
    && isSettlementProductionQuery(value);
}

/** All supplied rows/dependencies validate before ANY approval gate, even on an empty world. */
export function isPlanetEconomyQuery(value: unknown): value is PlanetEconomyQuery {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['planetId', 'year', 'settlements', 'reserveStock', 'outposts'],
    ['cloudSettlements', 'cloudPopulationConfig', 'economyTuning', 'populationTuning', 'ordinaryEconomyTuning'])
    || (value['planetId'] !== 'mars' && value['planetId'] !== 'venus') || !isFiniteQuantity(value['year'])
    || !isColonyResourceAmounts(value['reserveStock']) || !isEconomyDataArray(value['settlements'])
    || !isEconomyDataArray(value['outposts'])
    || (Object.hasOwn(value, 'cloudSettlements')
      && (!isEconomyDataArray(value['cloudSettlements'])
        || !value['cloudSettlements'].every(isCloudSettlementRecord)))
    || (Object.hasOwn(value, 'economyTuning') && value['economyTuning'] !== null
      && !isColonyEconomyTuning(value['economyTuning']))
    || (Object.hasOwn(value, 'ordinaryEconomyTuning') && !isColonyEconomyTuning(value['ordinaryEconomyTuning']))
    || (Object.hasOwn(value, 'populationTuning') && value['populationTuning'] !== null
      && !isColonyPopulationTuning(value['populationTuning']))
    || (Object.hasOwn(value, 'cloudPopulationConfig') && value['cloudPopulationConfig'] !== null
      && !isCloudSettlementPopulationConfig(value['cloudPopulationConfig']))) return false;
  for (const row of value['settlements']) if (!isPlanetEconomySettlementRow(row)) return false;
  for (const row of value['outposts']) if (!isOutpostConsumptionQuery(row)) return false;
  // The complete structural checks above narrow each collection; coherence never reads hostile fields.
  return hasCoherentPlanetEconomyFacts(value as unknown as PlanetEconomyQuery);
}