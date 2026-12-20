import type {
  ColonizationPlanetDefinition, ColonizationUnlockPolicy, EuropaState, PlanetTerraformingState,
  SettlementType,
} from '@app/core/models';
import { clamp } from '@app/shared/utils/math.utils';

export interface ColonizationUnlockContext {
  readonly year: number;
  readonly terraforming: PlanetTerraformingState | undefined;
  readonly europa: EuropaState;
  readonly completedTechs: readonly string[];
}

export interface ColonizationUnlockEvaluation {
  readonly isUnlocked: boolean;
  readonly policy: ColonizationUnlockPolicy | null;
  readonly settlementTypes: readonly SettlementType[];
}

export function evaluateColonizationUnlock(definition: ColonizationPlanetDefinition,
  context: ColonizationUnlockContext, bypassRequirements = false): ColonizationUnlockEvaluation {
  const policies = bypassRequirements ? definition.unlockPolicies.slice(0, 1)
    : definition.unlockPolicies.filter((candidate) =>
    candidate.requirements.every((requirement) => {
      const terraforming = context.terraforming;
      switch (requirement.type) {
        case 'choice_active':
          return terraforming?.activeChoiceIds.includes(requirement.choiceId) ?? false;
        case 'phase_progress':
          return getPhaseProgress(terraforming, requirement.phaseId, context.year) >= requirement.minimum;
        case 'tech_completed':
          return context.completedTechs.includes(requirement.techId);
        case 'always_available_active':
          return terraforming?.activeAlwaysAvailableIds.includes(requirement.optionId) ?? false;
        case 'venus_opening_decision':
          return terraforming?.venusOpeningDecision === requirement.decision;
        case 'europa_impacted':
          return context.europa.impacted;
        case 'state_flag':
          return terraforming?.stateFlags[requirement.flag] === true;
      }
    }));
  return { isUnlocked: policies.length > 0, policy: policies[0] ?? null,
    settlementTypes: [...new Set(policies.flatMap(policy => policy.settlementTypes))] };
}

export function getPhaseProgress(terraforming: PlanetTerraformingState | undefined,
  phaseId: string, year: number): number {
  if (!terraforming) return 0;
  if (terraforming.completedPhaseIds.includes(phaseId)) return 1;
  if (terraforming.currentPhaseId !== phaseId || terraforming.effectivePhaseDuration <= 0) return 0;
  return clamp((year - terraforming.phaseStartYear) / terraforming.effectivePhaseDuration, 0, 1);
}
