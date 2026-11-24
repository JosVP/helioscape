import type { PositiveCharacteristicStars } from '../../models/colonization-economy-tuning.model';
import { FOCUS_RESOURCE } from '../../models/colonization-production.model';
import type { RoleProductionResult } from '../../models/colonization-production.model';
import { isRoleProductionQuery } from '../../models/colonization-production.validation';
import { multiplyEconomyAmounts, withEconomyArithmetic } from '../../models/colonization-economy-arithmetic';

/** Explicit assigned-role arithmetic only; no tier inference or authored role policy. */
export function getRoleProduction(input: unknown): RoleProductionResult {
  return Object.freeze(withEconomyArithmetic(() => resolveRoleProduction(input)));
}

function resolveRoleProduction(input: unknown): RoleProductionResult {
  if (!isRoleProductionQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  if (input.economyTuning == null) return { status: 'approval_required', reason: 'economy_tuning' };
  if (input.outputModifier == null) return { status: 'approval_required', reason: 'output_modifier' };
  const resource = FOCUS_RESOURCE[input.focus];
  if (input.matchingStars === 0) {
    if (input.focus === 'mining') return { status: 'ready', resource, annualProduction: 0 };
    return { status: 'approval_required', reason: input.focus === 'agriculture'
      ? 'zero_fertility' : 'zero_habitability' };
  }
  const stars = input.matchingStars as PositiveCharacteristicStars;
  const annualProduction = multiplyEconomyAmounts(input.assignedPopulation,
    input.economyTuning.productionPerResidentYear[resource], input.economyTuning.starModifiers[stars],
    input.outputModifier);
  return { status: 'ready', resource, annualProduction };
}