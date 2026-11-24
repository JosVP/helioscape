import type { ColonyResourceAmounts } from '../../models/colonization-economy.model';
import type { ProductionPreparationFailure, RoleProductionQuery, RoleProductionReady,
  SettlementProductionResult } from '../../models/colonization-production.model';
import { isSettlementProductionQuery } from '../../models/colonization-production.validation';
import type { SettlementFocus } from '../../models/colonization-settlement.model';
import type { RegionCharacteristicSnapshot } from '../../models/colonization-characteristics.model';
import { getRoleProduction } from './colonization-role-production';
import { applySecondaryPotentialCap, getSecondaryRoleProduction } from './colonization-secondary-production';
import { getSecondaryFocusPopulationView } from './colonization-secondary-focus';
import { getSettlementTier } from './colonization-tier';
import { addEconomyAmounts, withEconomyArithmetic } from '../../models/colonization-economy-arithmetic';

export { getRoleProduction } from './colonization-role-production';
export { applySecondaryPotentialCap, getSecondaryRoleProduction } from './colonization-secondary-production';

function matchingStars(focus: SettlementFocus, traits: RegionCharacteristicSnapshot): number {
  switch (focus) {
    case 'agriculture': return traits.fertilityStars;
    case 'mining': return traits.effectiveMineralsStars;
    case 'city': return traits.habitabilityStars;
  }
}

function amounts(role: RoleProductionReady | null): ColonyResourceAmounts {
  return Object.freeze({ food: role?.resource === 'food' ? role.annualProduction : 0,
    minerals: role?.resource === 'minerals' ? role.annualProduction : 0,
    components: role?.resource === 'components' ? role.annualProduction : 0 });
}

/** Unused preparation. Whole-record validation precedes every dependency/environment gate. */
export function getSettlementProduction(input: unknown): SettlementProductionResult {
  return Object.freeze(withEconomyArithmetic(() => resolveSettlementProduction(input)));
}

function resolveSettlementProduction(input: unknown): SettlementProductionResult {
  if (!isSettlementProductionQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  if (input.secondaryRegionalPotential != null) {
    // This authored cap is independently evaluable without a tier or role-output guess.
    const cap = applySecondaryPotentialCap({ rawAssignedRoleOutput: 0,
      fullRegionalPotential: input.secondaryRegionalPotential.fullRoleProductionPerYear });
    if (cap.status === 'rejected') return cap;
  }
  const tier = getSettlementTier({ settlement: input.settlement,
    habitabilityStars: input.characteristics.habitabilityStars,
    economyTuning: input.economyTuning ?? null, populationTuning: input.populationTuning ?? null });
  if (tier.status !== 'ready') {
    if (tier.status === 'rejected') return { status: 'rejected', reason: tier.reason };
    // The reused adapter's union also includes unrelated growth gates; never expose them here.
    if (tier.reason === 'natural_growth_tuning' || tier.reason === 'role_modifier') {
      return { status: 'rejected', reason: 'invalid_input' };
    }
    return { status: 'approval_required', reason: tier.reason };
  }
  const allocation = getSecondaryFocusPopulationView(input.settlement);
  if (allocation.status !== 'ready') return { status: 'rejected', reason: 'invalid_input' };
  const view = allocation.view;
  const primaryQuery: RoleProductionQuery = { assignedPopulation: view.primaryPopulation,
    focus: view.primaryFocus, matchingStars: matchingStars(view.primaryFocus, input.characteristics),
    economyTuning: input.economyTuning ?? null, outputModifier: tier.outputModifier };
  const primary = getRoleProduction(primaryQuery);
  if (primary.status === 'rejected') return primary;
  let secondary: RoleProductionReady | null = null;
  let approval: ProductionPreparationFailure | null = view.secondaryFocus !== null && input.secondaryRegionalPotential == null
    ? { status: 'approval_required', reason: 'secondary_potential' }
    : primary.status === 'approval_required' ? primary : null;
  if (view.secondaryFocus !== null) {
    const result = getSecondaryRoleProduction({ ...primaryQuery,
      assignedPopulation: view.secondaryPopulation, focus: view.secondaryFocus,
      matchingStars: matchingStars(view.secondaryFocus, input.characteristics),
      secondaryRegionalPotential: input.secondaryRegionalPotential ?? null });
    if (result.status === 'rejected') return result;
    if (result.status === 'approval_required') approval ??= result;
    else secondary = result;
  }
  if (approval !== null) return approval;
  if (primary.status !== 'ready') return primary;
  const primaryAnnualProduction = amounts(primary);
  const secondaryAnnualProduction = amounts(secondary);
  const annualProduction = Object.freeze({ food: addEconomyAmounts(primaryAnnualProduction.food, secondaryAnnualProduction.food),
    minerals: addEconomyAmounts(primaryAnnualProduction.minerals, secondaryAnnualProduction.minerals),
    components: addEconomyAmounts(primaryAnnualProduction.components, secondaryAnnualProduction.components) });
  if (!Object.values(annualProduction).every(Number.isFinite)) {
    return { status: 'rejected', reason: 'arithmetic_overflow' };
  }
  return { status: 'ready', tier: tier.tier, annualProduction, primaryAnnualProduction, secondaryAnnualProduction };
}