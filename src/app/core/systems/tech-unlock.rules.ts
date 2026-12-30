import type { ResearchNode, ResearchWorldFactId, TechNode } from '@app/core/models';
import { MERCURY_OPENING_MISSION_ID } from '@app/core/models/mercury-opening.model';

export interface ResearchGateContext {
  readonly completedTechs: readonly string[];
  readonly mercuryMissionLaunched?: boolean;
  readonly hasWorldFact?: (fact: ResearchWorldFactId) => boolean;
  readonly dysonCoverageFraction?: number;
}

export interface TechUnlockContext extends ResearchGateContext {
  readonly hasPendingFork: boolean;
}

interface ResearchGateResult {
  readonly ids: readonly string[];
  readonly met: boolean;
}

export type ResearchGateCheck = ResearchGateResult & (
  | { readonly kind: 'launch' | 'knowledge' | 'alternative' | 'world' }
  | { readonly kind: 'dyson-coverage'; readonly requiredPercent: number }
);

type ResearchRequirements = Pick<ResearchNode,
  'requiresMercuryLaunch' | 'prerequisites' | 'spilloverPrerequisites' | 'anyOfPrerequisites'
  | 'requiredWorldFacts' | 'requiredDysonCoveragePercent'>;

export function evaluateResearchGates(node: ResearchRequirements, context: ResearchGateContext): ResearchGateCheck[] {
  const knows = (id: string) => context.completedTechs.includes(id);
  const requiredPercent = node.requiredDysonCoveragePercent;
  const coverage = context.dysonCoverageFraction;
  return [
    ...(node.requiresMercuryLaunch ? [{
      kind: 'launch' as const, ids: [MERCURY_OPENING_MISSION_ID], met: context.mercuryMissionLaunched === true,
    }] : []),
    ...[...node.prerequisites, ...node.spilloverPrerequisites].map(id => ({
      kind: 'knowledge' as const, ids: [id], met: knows(id),
    })),
    ...(node.anyOfPrerequisites ? [{
      kind: 'alternative' as const, ids: node.anyOfPrerequisites, met: node.anyOfPrerequisites.some(knows),
    }] : []),
    ...(node.requiredWorldFacts ?? []).map(fact => ({
      kind: 'world' as const, ids: [fact], met: context.hasWorldFact?.(fact) === true,
    })),
    ...(requiredPercent !== undefined ? [{
      kind: 'dyson-coverage' as const, ids: ['dyson-coverage'], requiredPercent,
      met: coverage !== undefined && coverage >= requiredPercent / 100,
    }] : []),
  ];
}

export function canUnlockTech(node: TechNode | undefined, context: TechUnlockContext): boolean {
  return !!node && !node.postV1 && !context.hasPendingFork && !context.completedTechs.includes(node.id)
    && evaluateResearchGates(node, context).every(gate => gate.met);
}
