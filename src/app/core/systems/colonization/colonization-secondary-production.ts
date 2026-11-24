import type { SecondaryPotentialCapResult, RoleProductionResult } from '../../models/colonization-production.model';
import { isSecondaryPotentialCapQuery, isSecondaryRoleProductionQuery } from '../../models/colonization-production.validation';
import { getRoleProduction } from './colonization-role-production';
import { multiplyEconomyAmounts, withEconomyArithmetic } from '../../models/colonization-economy-arithmetic';

/** Known 50% cap contract, isolated for replacement when D3's potential source is approved.
 * Both inputs are tonnes/year. Do NOT halve assigned-resident output or derive capacity here.
 */
export function applySecondaryPotentialCap(input: unknown): SecondaryPotentialCapResult {
  return Object.freeze(withEconomyArithmetic(() => resolveSecondaryPotentialCap(input)));
}

function resolveSecondaryPotentialCap(input: unknown): SecondaryPotentialCapResult {
  if (!isSecondaryPotentialCapQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  const cap = multiplyEconomyAmounts(input.fullRegionalPotential, 0.5);
  return { status: 'ready', annualProduction: Math.min(input.rawAssignedRoleOutput, cap) };
}

/** Missing potential gates even at activation (S=0); explicit query data is not live approval. */
export function getSecondaryRoleProduction(input: unknown): RoleProductionResult {
  return Object.freeze(resolveSecondaryRoleProduction(input));
}

function resolveSecondaryRoleProduction(input: unknown): RoleProductionResult {
  if (!isSecondaryRoleProductionQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  const raw = getRoleProduction({ assignedPopulation: input.assignedPopulation, focus: input.focus,
    matchingStars: input.matchingStars, outputModifier: input.outputModifier ?? null,
    economyTuning: input.economyTuning ?? null });
  if (raw.status === 'rejected') return raw;
  if (input.secondaryRegionalPotential == null) return { status: 'approval_required', reason: 'secondary_potential' };
  // Cap range is independently evaluable even when the assigned role awaits approval.
  const capped = applySecondaryPotentialCap({ rawAssignedRoleOutput: raw.status === 'ready' ? raw.annualProduction : 0,
    fullRegionalPotential: input.secondaryRegionalPotential.fullRoleProductionPerYear });
  if (capped.status === 'rejected') return capped;
  if (raw.status !== 'ready') return raw;
  return capped.status === 'ready' ? { ...raw, annualProduction: capped.annualProduction } : capped;
}