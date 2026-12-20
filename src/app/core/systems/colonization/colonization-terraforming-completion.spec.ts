import { describe, expect, it } from 'vitest';
import authored from '../../../../../public/data/terraforming.json';
import type { PlanetBioComposerState, PlanetTerraformingState, TerraformingData, TerraformingPlanetData } from '@app/core/models';
import { getTerraformingCompletion } from './colonization-terraforming-completion';
import { projectionMatchesPath } from './colonization-projection';

const definitions = (authored as unknown as TerraformingData).planets;
function state(definition: TerraformingPlanetData, decision: PlanetTerraformingState['venusOpeningDecision']): PlanetTerraformingState {
  const variant = decision === 'wild' ? 'wild_venus' : decision === 'europa_impact' ? 'europa_impact' : 'default';
  const phases = definition.phases.filter(phase => projectionMatchesPath(phase.pathVariant, variant));
  const final = [...phases].sort((a, b) => b.order - a.order)[0];
  return { planetId: definition.planetId, currentPhaseId: final.id, venusOpeningDecision: decision,
    phaseStartYear: 2040, effectivePhaseDuration: 0, activeChoiceIds: [], activeBoostIds: [],
    activeAlwaysAvailableIds: [], sliderValues: {}, pendingPhaseEvent: null, firedPhaseEventIds: [],
    crossPlanetFlagsSet: [], completedPhaseIds: [...(definition.openingDecision ? [definition.openingDecision.id] : []),
      ...phases.filter(phase => phase.id !== final.id).map(phase => phase.id)],
    completedPhaseYears: {},
    stateFlags: {}, dysonShadeInTransit: [], asteroidDeliveries: [], actionDeliveries: [],
    waterLevelKm3: 0, controlledWater: null };
}
function composer(planetId: string, progressFraction = 1): PlanetBioComposerState {
  return { planetId, committed: true, slots: [], progressFraction, progressStartYear: 2040,
    progressDurationYears: 20, firedMilestoneIds: [] };
}

describe('canonical final-path terraforming completion', () => {
  it.each([
    { planetId: 'mars' as const, decision: null },
    { planetId: 'venus' as const, decision: 'wild' as const },
    { planetId: 'venus' as const, decision: 'europa_impact' as const },
  ])('checks final bio owner for $planetId / $decision independently of civilization', ({ planetId, decision }) => {
    const definition = definitions[planetId];
    const current = state(definition, decision);
    expect(getTerraformingCompletion(definition, current, composer(planetId)).isComplete).toBe(true);
    expect(getTerraformingCompletion(definition, current, composer(planetId, 0.999999)).isComplete).toBe(false);
    expect(getTerraformingCompletion(definition, current, { ...composer(planetId), committed: false }).isComplete).toBe(false);
    expect(getTerraformingCompletion(definition, current, composer('earth')).isComplete).toBe(false);
    expect(getTerraformingCompletion(definition, current, null).isComplete).toBe(false);
    expect(getTerraformingCompletion(definition, { ...current, completedPhaseIds: [] }, composer(planetId)).isComplete).toBe(false);
  });

  it('does not accept the other Venus branch prerequisite even if bio is labelled complete', () => {
    for (const decision of ['wild', 'europa_impact'] as const) {
      const current = state(definitions.venus, decision);
      const other = state(definitions.venus, decision === 'wild' ? 'europa_impact' : 'wild');
      expect(getTerraformingCompletion(definitions.venus, { ...current,
        completedPhaseIds: [...other.completedPhaseIds, current.currentPhaseId] }, composer('venus')).isComplete).toBe(false);
    }
  });

  it('requires final completion evidence for non-bio paths, not a current label', () => {
    const definition = structuredClone(definitions.mars);
    const final = definition.phases[definition.phases.length - 1];
    final.type = 'standard';
    const current = state(definition, null);
    expect(getTerraformingCompletion(definition, current, null).isComplete).toBe(false);
    expect(getTerraformingCompletion(definition, { ...current,
      completedPhaseIds: [...current.completedPhaseIds, final.id] }, null).isComplete).toBe(true);
  });

  it('rejects missing state, unresolved Venus path and ambiguous/cyclic authored finals', () => {
    expect(getTerraformingCompletion(definitions.mars, null, null).status).toBe('unavailable');
    expect(getTerraformingCompletion(definitions.venus, state(definitions.venus, null), null).status).toBe('unavailable');
    const definition = structuredClone(definitions.mars);
    const final = definition.phases[definition.phases.length - 1];
    final.prerequisitePhaseIds = [final.id];
    const current = state(definition, null);
    current.completedPhaseIds.push(final.id);
    expect(getTerraformingCompletion(definition, current, composer('mars')).isComplete).toBe(false);
    definition.phases.push({ ...final, id: 'ambiguous-final' });
    expect(getTerraformingCompletion(definition, current, composer('mars')).status).toBe('unavailable');
  });
});