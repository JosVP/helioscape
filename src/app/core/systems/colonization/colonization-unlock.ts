import type {
  ColonizationPlanetDefinition, ColonizationUnlockPolicy, EuropaState, PlanetTerraformingState,
} from '@app/core/models';
import { clamp } from '@app/shared/utils/math.utils';

export interface ColonizationUnlockContext {
  readonly year: number;
  readonly terraforming: PlanetTerraformingState | undefined;
  readonly europa: EuropaState;
}

export interface ColonizationUnlockEvaluation {
  readonly isUnlocked: boolean;
  readonly policy: ColonizationUnlockPolicy | null;
}

export function evaluateColonizationUnlock(definition: ColonizationPlanetDefinition,
  context: ColonizationUnlockContext, bypassRequirements = false): ColonizationUnlockEvaluation {
  const policy = bypassRequirements ? definition.unlockPolicies[0] ?? null
    : definition.unlockPolicies.find((candidate) =>
    candidate.requirements.every((requirement) => {
      const terraforming = context.terraforming;
      switch (requirement.type) {
        case 'choice_active':
          return terraforming?.activeChoiceIds.includes(requirement.choiceId) ?? false;
        case 'phase_progress':
          return getPhaseProgress(terraforming, requirement.phaseId, context.year) >= requirement.minimum;
        case 'venus_opening_decision':
          return terraforming?.venusOpeningDecision === requirement.decision;
        case 'europa_impacted':
          return context.europa.impacted;
        case 'state_flag':
          return terraforming?.stateFlags[requirement.flag] === true;
      }
    })) ?? null;
  return { isUnlocked: policy !== null, policy };
}

export function getPhaseProgress(terraforming: PlanetTerraformingState | undefined,
  phaseId: string, year: number): number {
  if (!terraforming) return 0;
  if (terraforming.completedPhaseIds.includes(phaseId)) return 1;
  if (terraforming.currentPhaseId !== phaseId || terraforming.effectivePhaseDuration <= 0) return 0;
  return clamp((year - terraforming.phaseStartYear) / terraforming.effectivePhaseDuration, 0, 1);
}
