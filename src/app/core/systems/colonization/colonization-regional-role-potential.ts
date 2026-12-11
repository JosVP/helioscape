import { multiplyEconomyAmounts, withEconomyArithmetic } from '../../models/colonization-economy-arithmetic';
import type { PositiveCharacteristicStars } from '../../models/colonization-economy-tuning.model';
import { FOCUS_RESOURCE } from '../../models/colonization-production.model';
import type { RegionalRolePotentialResult } from '../../models/colonization-regional-role-potential.model';
import { isRegionalRolePotentialQuery } from '../../models/colonization-regional-role-potential.validation';

/** Approved D3 full potential in tonnes/year. Capacity includes area exactly once. */
export function getRegionalRolePotential(input: unknown): RegionalRolePotentialResult {
  return Object.freeze(withEconomyArithmetic(() => resolveRegionalRolePotential(input)));
}

function resolveRegionalRolePotential(input: unknown): RegionalRolePotentialResult {
  if (!isRegionalRolePotentialQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  if (input.economyTuning == null) return { status: 'approval_required', reason: 'economy_tuning' };
  if (input.outputModifier == null) return { status: 'approval_required', reason: 'output_modifier' };
  const fullRoleProductionPerYear = input.matchingStars === 0 ? 0 : multiplyEconomyAmounts(input.softCapacity,
    input.economyTuning.productionPerResidentYear[FOCUS_RESOURCE[input.focus]],
    input.economyTuning.starModifiers[input.matchingStars as PositiveCharacteristicStars], input.outputModifier);
  return { status: 'ready', focus: input.focus, fullRoleProductionPerYear };
}