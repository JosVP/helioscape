import type { OutpostConsumptionResult, PopulationConsumptionResult } from '../../models/colonization-consumption.model';
import { isOutpostConsumptionQuery, isPopulationConsumptionQuery,
  isSettlementConsumptionQuery } from '../../models/colonization-consumption.validation';
import type { ColonyResourceAmounts } from '../../models/colonization-economy.model';
import { multiplyEconomyAmounts, withEconomyArithmetic } from '../../models/colonization-economy-arithmetic';

/** All residents count once, including secondary assignees; no City or cloud factor. */
export function getPopulationConsumption(input: unknown): PopulationConsumptionResult {
  return Object.freeze(withEconomyArithmetic(() => resolvePopulationConsumption(input)));
}

function resolvePopulationConsumption(input: unknown): PopulationConsumptionResult {
  if (!isPopulationConsumptionQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  if (input.economyTuning == null) return { status: 'approval_required', reason: 'economy_tuning' };
  const rates = input.economyTuning.consumptionPerResidentYear;
  const annualConsumption: ColonyResourceAmounts = Object.freeze({ food: multiplyEconomyAmounts(input.population, rates.food),
    minerals: multiplyEconomyAmounts(input.population, rates.minerals),
    components: multiplyEconomyAmounts(input.population, rates.components) });
  return Object.values(annualConsumption).every(Number.isFinite) ? { status: 'ready', annualConsumption }
    : { status: 'rejected', reason: 'arithmetic_overflow' };
}

/** Real ordinary/cloud records only. Special projects cannot enter the ordinary pool. */
export function getSettlementConsumption(input: unknown): PopulationConsumptionResult {
  if (!isSettlementConsumptionQuery(input)) return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  return getPopulationConsumption({ population: input.settlement.population, economyTuning: input.economyTuning ?? null });
}

/** Isolated Food/Components imports, never generic ordinary Minerals needs or local output. */
export function getOutpostConsumption(input: unknown): OutpostConsumptionResult {
  return Object.freeze(withEconomyArithmetic(() => resolveOutpostConsumption(input)));
}

function resolveOutpostConsumption(input: unknown): OutpostConsumptionResult {
  if (!isOutpostConsumptionQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  if (input.importRates == null) return { status: 'approval_required', reason: 'outpost_import_tuning' };
  const annualImports: ColonyResourceAmounts = Object.freeze({
    food: multiplyEconomyAmounts(input.outpost.population, input.importRates.food), minerals: 0,
    components: multiplyEconomyAmounts(input.outpost.population, input.importRates.components) });
  return Object.values(annualImports).every(Number.isFinite) ? { status: 'ready', annualImports }
    : { status: 'rejected', reason: 'arithmetic_overflow' };
}