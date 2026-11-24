import type { PlanetBioComposerState, PlanetTerraformingState, TerraformingPlanetData, TerraformingPhase } from '@app/core/models';
import { getActiveProjectionContext, projectionMatchesPath } from './colonization-projection';

export interface TerraformingCompletionRead {
  readonly status: 'evaluated' | 'unavailable';
  readonly finalPhaseId: string | null;
  readonly isComplete: boolean;
}

/** Canonical authored path prerequisites and bio-composer owner; never a numeric phase proxy. */
export function getTerraformingCompletion(definition: TerraformingPlanetData,
  state: PlanetTerraformingState | null, composer: PlanetBioComposerState | null): TerraformingCompletionRead {
  if (!state || state.planetId !== definition.planetId || definition.phases.length === 0
    || definition.planetId === 'venus' && state.venusOpeningDecision === null) return unavailable();
  const variant = getActiveProjectionContext(state).activeVariant;
  const phases = definition.phases.filter(phase => projectionMatchesPath(phase.pathVariant, variant));
  const final = [...phases].sort((left, right) => right.order - left.order)[0];
  if (!final || phases.filter(phase => phase.order === final.order).length !== 1) return unavailable();
  const completed = new Set(state.completedPhaseIds);
  const allPhases = definition.openingDecision ? [definition.openingDecision, ...phases] : phases;
  const prerequisitesMet = (phase: TerraformingPhase, visited: ReadonlySet<string>): boolean => {
    if (visited.has(phase.id)) return false;
    const nextVisited = new Set([...visited, phase.id]);
    const ready = (id: string): boolean => {
      const prerequisite = allPhases.find(item => item.id === id);
      return !!prerequisite && completed.has(id) && prerequisitesMet(prerequisite, nextVisited);
    };
    return phase.prerequisitePhaseIds.every(ready)
      && (!(phase.prerequisiteAnyPhaseIds?.length) || phase.prerequisiteAnyPhaseIds.some(ready));
  };
  if (!prerequisitesMet(final, new Set())) return { status: 'evaluated', finalPhaseId: final.id, isComplete: false };
  if (final.type !== 'bio_hook') return { status: 'evaluated', finalPhaseId: final.id, isComplete: completed.has(final.id) };
  if (final.completionCriteria.type !== 'progress_fraction') return unavailable();
  const threshold = final.completionCriteria.threshold;
  if (threshold === undefined || !Number.isFinite(threshold) || threshold <= 0 || threshold > 1) return unavailable();
  const isComplete = (state.currentPhaseId === final.id || completed.has(final.id))
    && composer?.planetId === definition.planetId && composer.committed
    && Number.isFinite(composer.progressFraction) && composer.progressFraction >= threshold;
  return { status: 'evaluated', finalPhaseId: final.id, isComplete: !!isComplete };
}

function unavailable(): TerraformingCompletionRead {
  return { status: 'unavailable', finalPhaseId: null, isComplete: false };
}