import { isOutpostConsumptionQuery } from './colonization-consumption.validation';
import { hasContractKeys, isContractObject, isFiniteQuantity } from './colonization-contract-validation';
import { hasCoherentPlanetEconomyFacts, isEconomyDataArray } from './colonization-economy-query-helpers';
import type { PlanetEconomyQuery, PlanetEconomySettlementRow } from './colonization-economy-query.model';
import { isColonyEconomyTuning, isColonyPopulationTuning, isColonyResourceAmounts } from './colonization-economy.validation';
import { isSettlementProductionQuery } from './colonization-production.validation';

export function isPlanetEconomySettlementRow(value: unknown): value is PlanetEconomySettlementRow {
  return isContractObject(value) && hasContractKeys(value, ['settlement', 'characteristics'], ['secondaryRegionalPotential'])
    && isSettlementProductionQuery(value);
}

/** All supplied rows/dependencies validate before ANY approval gate, even on an empty world. */
export function isPlanetEconomyQuery(value: unknown): value is PlanetEconomyQuery {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['planetId', 'year', 'settlements', 'reserveStock', 'outposts'], ['economyTuning', 'populationTuning'])
    || (value['planetId'] !== 'mars' && value['planetId'] !== 'venus') || !isFiniteQuantity(value['year'])
    || !isColonyResourceAmounts(value['reserveStock']) || !isEconomyDataArray(value['settlements'])
    || !isEconomyDataArray(value['outposts'])
    || (Object.hasOwn(value, 'economyTuning') && value['economyTuning'] !== null
      && !isColonyEconomyTuning(value['economyTuning']))
    || (Object.hasOwn(value, 'populationTuning') && value['populationTuning'] !== null
      && !isColonyPopulationTuning(value['populationTuning']))) return false;
  for (const row of value['settlements']) if (!isPlanetEconomySettlementRow(row)) return false;
  for (const row of value['outposts']) if (!isOutpostConsumptionQuery(row)) return false;
  // The complete structural checks above narrow each collection; coherence never reads hostile fields.
  return hasCoherentPlanetEconomyFacts(value as unknown as PlanetEconomyQuery);
}