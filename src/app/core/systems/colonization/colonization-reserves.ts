import type { ResourceIntervalResult } from '../../models/colonization-reserves.model';
import { isResourceIntervalResult } from '../../models/colonization-reserves-result.validation';
import { isResourceIntervalQuery } from '../../models/colonization-reserves.validation';
import { addEconomyAmounts, multiplyEconomyAmounts, subtractEconomyAmounts,
  withEconomyArithmetic } from '../../models/colonization-economy-arithmetic';

/** Pure accounting only: no Mercury debit, clock, mutation or expansion approval.
 * Inputs describe the preceding interval, not the population in a later display query.
 * No epsilon, integer ceiling or cost rounding; reject complete operand absorption.
 */
export function settleResourceInterval(input: unknown): ResourceIntervalResult {
  return Object.freeze(withEconomyArithmetic(() => resolveResourceInterval(input)));
}

function resolveResourceInterval(input: unknown): ResourceIntervalResult {
  if (!isResourceIntervalQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  const capacity = multiplyEconomyAmounts(input.annualConsumption, input.reserveCapacityConsumptionRatio);
  const intervalProduction = multiplyEconomyAmounts(input.annualProduction, input.elapsedYears);
  const intervalConsumption = multiplyEconomyAmounts(input.annualConsumption, input.elapsedYears);
  const annualNet = subtractEconomyAmounts(input.annualProduction, input.annualConsumption);
  const runningNet = subtractEconomyAmounts(intervalProduction, intervalConsumption);
  const intervalNet = subtractEconomyAmounts(runningNet, input.additionalCosts);
  if (![capacity, annualNet, intervalProduction, intervalConsumption, runningNet, intervalNet]
    .every(Number.isFinite)) return { status: 'rejected', reason: 'arithmetic_overflow' };
  const runningDeficit = Math.max(0, -runningNet);
  const runningStockDraw = Math.min(input.startingStock, runningDeficit);
  const runningImports = subtractEconomyAmounts(runningDeficit, runningStockDraw);
  const stockAfterDemand = subtractEconomyAmounts(input.startingStock, runningStockDraw);
  const surplus = Math.max(0, runningNet);
  // Explicit end-of-interval costs use the surplus BEFORE it can fill storage.
  const surplusForCosts = Math.min(surplus, input.additionalCosts);
  const costsAfterSurplus = subtractEconomyAmounts(input.additionalCosts, surplusForCosts);
  const stockForCosts = Math.min(stockAfterDemand, costsAfterSurplus);
  const costImports = subtractEconomyAmounts(costsAfterSurplus, stockForCosts);
  const remainingStock = subtractEconomyAmounts(stockAfterDemand, stockForCosts);
  const remainingSurplus = subtractEconomyAmounts(surplus, surplusForCosts);
  const storedSurplus = Math.min(remainingSurplus, Math.max(0, subtractEconomyAmounts(capacity, remainingStock)));
  // Subtraction/min stages avoid an overflowing startingStock + surplus intermediate.
  const result: ResourceIntervalResult = { status: 'ready', capacity, annualNet, intervalNet,
    intervalProduction, intervalConsumption, endingStock: addEconomyAmounts(remainingStock, storedSurplus),
    uncoveredImports: addEconomyAmounts(runningImports, costImports),
    wastedOutput: subtractEconomyAmounts(remainingSurplus, storedSurplus),
    localSupplyConsumedByCosts: addEconomyAmounts(surplusForCosts, stockForCosts) };
  // D4 is unresolved; all independently evaluable arithmetic above precedes this approval.
  if (input.startingStock > capacity) return { status: 'approval_required', reason: 'reserve_capacity_shrink' };
  return isResourceIntervalResult(result) ? result : { status: 'rejected', reason: 'arithmetic_overflow' };
}