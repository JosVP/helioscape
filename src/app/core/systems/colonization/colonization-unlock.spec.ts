import { describe, expect, it } from 'vitest';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import type {
  ColonizationPlanetDefinition, EuropaState, PlanetTerraformingState,
} from '@app/core/models';
import { evaluateColonizationUnlock } from './colonization-unlock';

const mars = marsJson as unknown as ColonizationPlanetDefinition;
const venus = venusJson as unknown as ColonizationPlanetDefinition;
const europa: EuropaState = { missionAuthorised: false, impactYear: 0, impacted: false,
  lifeConfirmed: false, venusSolarDayResult: 0, venusOceanCoverageResult: 0 };

describe('colonization unlock policies', () => {
  it('bypasses Mars and Venus requirements when debug colonization is enabled', () => {
    const marsEvaluation = evaluateColonizationUnlock(mars,
      { year: 2033, terraforming: undefined, europa, completedTechs: [] }, true);
    const venusEvaluation = evaluateColonizationUnlock(venus,
      { year: 2033, terraforming: undefined, europa, completedTechs: [] }, true);

    expect(marsEvaluation.policy?.settlementTypes).toEqual(['surface']);
    expect(venusEvaluation.policy?.settlementTypes).toEqual(['cloud']);
  });

  it('blocks Mars orbital-laser settlements until destructive warming completes', () => {
    const active = makeTerraforming('mars', 'mars_phase_1_warming',
      ['mars_p1_orbital_lasers'], [], null);
    expect(evaluateColonizationUnlock(mars, { year: 2080, terraforming: active, europa,
      completedTechs: [] }).isUnlocked)
      .toBe(false);
    const complete = { ...active, completedPhaseIds: ['mars_phase_1_warming'] };
    expect(evaluateColonizationUnlock(mars, { year: 2080, terraforming: complete, europa,
      completedTechs: [] }).policy?.id)
      .toBe('mars_post_warming_stabilized');
  });

  it('allows sealed Mars pioneers during gentler statite warming', () => {
    const state = makeTerraforming('mars', 'mars_phase_1_warming',
      ['mars_p1_statite_mirrors'], [], null);
    expect(evaluateColonizationUnlock(mars, { year: 2048, terraforming: state, europa,
      completedTechs: [] }).policy?.id)
      .toBe('mars_statite_sealed_pioneers');
  });

  it('allows Wild Venus cloud settlements during controlled cooling', () => {
    const state = makeTerraforming('venus', 'venus_phase_1_cooling', [], [], 'wild');
    expect(evaluateColonizationUnlock(venus, { year: 2083, terraforming: state, europa,
      completedTechs: [] }).policy?.id)
      .toBe('venus_wild_controlled_cooling');
  });

  it('opens Wild Venus early after the authored thermal-stratification outcome', () => {
    const state = makeTerraforming('venus', 'venus_phase_1_cooling', [], [], 'wild');
    state.stateFlags['venus_cloud_settlement_early_available'] = true;
    expect(evaluateColonizationUnlock(venus, { year: 2043, terraforming: state, europa,
      completedTechs: [] }).policy?.id)
      .toBe('venus_wild_early_stratification');
  });

  it('unlocks surface and marine settlement types only through their separate prerequisites', () => {
    const stable = { ...makeTerraforming('venus', 'venus_phase_3_wild', [],
      ['venus_phase_1_cooling'], 'wild'),
    activeAlwaysAvailableIds: ['venus_aa_daynight_mirrors'] };
    const surface = evaluateColonizationUnlock(venus, { year: 2100, terraforming: stable, europa,
      completedTechs: ['venus_cloud_settlement_descent'] });
    expect(surface.settlementTypes).toEqual(['cloud', 'surface']);

    const noMirrors = { ...stable, activeAlwaysAvailableIds: [] };
    expect(evaluateColonizationUnlock(venus, { year: 2100, terraforming: noMirrors, europa,
      completedTechs: ['venus_cloud_settlement_descent'] }).settlementTypes).toEqual(['cloud']);
    expect(evaluateColonizationUnlock(venus, { year: 2100, terraforming: stable, europa,
      completedTechs: ['venus_marine_habitats'] }).settlementTypes).toEqual(['cloud', 'marine']);
  });

  it('holds Europa-impact Venus until impact and cooling stabilization complete', () => {
    const state = makeTerraforming('venus', 'venus_phase_1_cooling', [], [], 'europa_impact');
    const impacted = { ...europa, impacted: true };
    expect(evaluateColonizationUnlock(venus, { year: 2100, terraforming: state, europa: impacted,
      completedTechs: [] }).isUnlocked)
      .toBe(false);
    const stable = { ...state, completedPhaseIds: ['venus_phase_1_cooling'] };
    expect(evaluateColonizationUnlock(venus, { year: 2100, terraforming: stable, europa,
      completedTechs: [] }).isUnlocked)
      .toBe(false);
    expect(evaluateColonizationUnlock(venus,
      { year: 2100, terraforming: stable, europa: impacted, completedTechs: [] }).policy?.id)
      .toBe('venus_europa_impact_stabilized');
  });
});

function makeTerraforming(planetId: string, phaseId: string, choices: string[], completed: string[],
  decision: 'wild' | 'europa_impact' | null): PlanetTerraformingState {
  return { planetId, currentPhaseId: phaseId, phaseStartYear: 2033, effectivePhaseDuration: 100,
    activeChoiceIds: choices, activeBoostIds: [], activeAlwaysAvailableIds: [],
    venusOpeningDecision: decision, sliderValues: {}, pendingPhaseEvent: null,
    firedPhaseEventIds: [], crossPlanetFlagsSet: [], completedPhaseIds: completed,
    completedPhaseYears: {}, stateFlags: {},
    dysonShadeInTransit: [], asteroidDeliveries: [], actionDeliveries: [], waterLevelKm3: 0, controlledWater: null };
}
