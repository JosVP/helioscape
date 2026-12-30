import type { ResearchMilestoneId, ResearchWorldFactId } from '@app/core/models';
import type { GameStateService } from '../game-state.service';
import type { DataService } from '../data.service';

export function getResearchMilestoneYear(
  id: ResearchMilestoneId, state: GameStateService, data: DataService,
): number | undefined {
  switch (id) {
    case 'mars_ocean_confirmed': {
      const mars = state.terraforming()['mars'];
      const water = mars?.controlledWater;
      return water && mars.completedPhaseIds.includes('mars_phase_4_water')
        && mars.waterLevelKm3 - water.initialVolumeKm3 >= water.targetVolumeKm3
        ? mars.completedPhaseYears['mars_phase_4_water'] : undefined;
    }
    case 'mars_soil_restored':
      return getMarsBioCompletionYear('mars-bio-2', state, data);
    case 'mars_coastal_ecosystems_established':
      return getMarsBioCompletionYear('mars-bio-3', state, data);
    case 'venus_carbonate_processing_underway': {
      const choiceId = 'venus_p2_carbonate_seeding';
      return state.terraforming()['venus']?.activeChoiceIds.includes(choiceId)
        ? state.planets()['venus']?.terraformingChoices[choiceId]?.startedYear : undefined;
    }
  }
}

export function hasResearchWorldFact(id: ResearchWorldFactId, state: GameStateService, data: DataService): boolean {
  switch (id) {
    case 'first_era_complete':
      return state.completedMilestones().includes(id);
    case 'venus_terminator_propulsion_failure':
      return Object.values(state.colonization().venus.terminatorCities)
        .some(({ propulsion }) => propulsion.firstFailureYear !== null
          && propulsion.firstFailureYear === propulsion.robustResearchAvailableYear);
    default:
      return getResearchMilestoneYear(id, state, data) !== undefined;
  }
}

function getMarsBioCompletionYear(phaseId: string, state: GameStateService, data: DataService): number | undefined {
  const phases = state.bioPhases()['mars']?.phases;
  if (!phases) return undefined;
  const index = data.getBioPhases('mars').findIndex(def => def.id === phaseId);
  const phase = phases[index];
  return phase?.status === 'complete' ? phase.completedYear : undefined;
}
