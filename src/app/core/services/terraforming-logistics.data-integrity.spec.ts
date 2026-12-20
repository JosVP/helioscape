import type {
  AlwaysAvailableOption,
  TerraformingChoiceDefinition,
  TerraformingData,
  TerraformingInfrastructureRequirement,
} from '@app/core/models';
import { describe, expect, it } from 'vitest';
import mercuryComponents from '../../../../public/data/mercury-components.json';
import mercuryDestinations from '../../../../public/data/mercury-destinations.json';
import bioPhases from '../../../../public/data/bio-phases.json';
import terraformingJson from '../../../../public/data/terraforming.json';
import { venusColonization } from '@app/core/testing/colonization-test-data';

const terraforming = terraformingJson as TerraformingData;

const EXPECTED_CHOICE_INFRA: Readonly<Record<string, readonly string[]>> = {
  mars_p1_orbital_lasers: ['orbital_laser@mars'],
  mars_p2_titan_nitrogen: [
    'atmospheric_harvester@titan',
    'dyson_energy_relay@titan',
    'mass_driver@titan',
    'skyhook@mars',
  ],
  mars_p2_venus_export: ['dyson_energy_relay@venus', 'mass_driver@venus', 'skyhook@mars'],
  mars_p2_regolith_extraction: ['dyson_energy_relay@mars'],
  mars_p3_l1_shield: ['dyson_energy_relay@mars'],
  mars_p3_equatorial_ring: ['dyson_energy_relay@mars'],
  mars_p4_europa_export: [
    'dyson_energy_relay@europa', 'ice_extraction_complex@europa', 'mass_driver@europa',
  ],
  mars_p4_ganymede_export: [
    'dyson_energy_relay@ganymede',
    'ice_extraction_complex@ganymede',
    'mass_driver@ganymede',
  ],
  mars_p4_callisto_export: [
    'dyson_energy_relay@callisto',
    'ice_extraction_complex@callisto',
    'mass_driver@callisto',
  ],
  mars_p4_asteroid_belt: ['asteroid_redirect_fleet@asteroid_belt'],
  venus_od_europa_impact: [
    'europa_anchoring_network@europa',
    'europa_redirection_array@europa',
    'europa_guidance_fleet@europa',
  ],
  venus_od_callisto_impact: [
    'europa_anchoring_network@callisto',
    'europa_redirection_array@callisto',
    'europa_guidance_fleet@callisto',
  ],
  venus_od_ganymede_impact: [
    'europa_anchoring_network@ganymede',
    'europa_redirection_array@ganymede',
    'europa_guidance_fleet@ganymede',
  ],
  venus_p2_co2_tank_depot: ['dyson_energy_relay@venus', 'mass_driver@venus'],
  venus_p3a_terminator_rail: ['colony@venus', 'fusion_backup_reactor@venus', 'skyhook@venus'],
  venus_p3a_stationary_infrastructure: [
    'colony@venus',
    'fusion_backup_reactor@venus',
    'skyhook@venus',
  ],
  venus_p4_europa_export: [
    'dyson_energy_relay@europa', 'ice_extraction_complex@europa', 'mass_driver@europa',
  ],
  venus_p4_ganymede_export: [
    'dyson_energy_relay@ganymede',
    'ice_extraction_complex@ganymede',
    'mass_driver@ganymede',
  ],
  venus_p4_callisto_export: [
    'dyson_energy_relay@callisto',
    'ice_extraction_complex@callisto',
    'mass_driver@callisto',
  ],
  venus_p4_asteroid_belt: ['asteroid_redirect_fleet@asteroid_belt'],
};

const EXPECTED_OPTION_INFRA: Readonly<Record<string, readonly string[]>> = {
  mars_aa_magnetic_protection: ['dyson_energy_relay@mars'],
  mars_aa_sggf: ['dyson_energy_relay@mars'],
  mars_aa_laser_redeploy_titan: ['orbital_laser@mars'],
  venus_aa_export_nitrogen_to_mars: ['dyson_energy_relay@venus', 'mass_driver@venus'],
  venus_aa_daynight_mirrors: ['venus_daynight_mirror@venus'],
};

function requirementKeys(
  requirements: readonly TerraformingInfrastructureRequirement[] | undefined
): string[] {
  return (requirements ?? [])
    .map((requirement) => `${requirement.componentId}@${requirement.targetId}`)
    .sort();
}

function allChoices(): TerraformingChoiceDefinition[] {
  return Object.values(terraforming.planets).flatMap((planet) => [
    ...(planet.openingDecision?.choices ?? []),
    ...planet.phases.flatMap((phase) => phase.choices),
  ]);
}

function allOptions(): AlwaysAvailableOption[] {
  return Object.values(terraforming.planets).flatMap((planet) => planet.alwaysAvailable);
}

describe('terraforming logistics data', () => {
  it('uses named funded equipment instead of generic components for the Europa impact', () => {
    const choice = terraforming.planets.venus.openingDecision?.choices
      .find(item => item.id === 'venus_od_europa_impact');
    expect(choice?.cost.mercuryComponents).toBeUndefined();
    expect(choice?.cost.dysonPercent).toBeUndefined();
    expect(requirementKeys(choice?.requiredInfrastructure)).toEqual(
      [...EXPECTED_CHOICE_INFRA['venus_od_europa_impact']].sort());
  });

  it('authors distinct output and safety for both export sources at each destination', () => {
    for (const planetId of ['mars', 'venus'] as const) {
      const choices =
        terraforming.planets[planetId].phases.find(
          (phase) => phase.id === `${planetId}_phase_4_water`
        )?.choices ?? [];
      const ganymede = choices.find((choice) => choice.jovianExportConfig?.source === 'ganymede');
      const callisto = choices.find((choice) => choice.jovianExportConfig?.source === 'callisto');

      expect(ganymede?.jovianExportConfig?.outputRating).toBeGreaterThan(
        callisto?.jovianExportConfig?.outputRating ?? 0
      );
      expect(ganymede?.jovianExportConfig?.extractionRate).toBeGreaterThan(
        callisto?.jovianExportConfig?.extractionRate ?? 0
      );
      expect(callisto?.jovianExportConfig?.safetyRating).toBeGreaterThan(
        ganymede?.jovianExportConfig?.safetyRating ?? 0
      );
    }
  });

  it('matches the audited infrastructure requirements for every choice and option', () => {
    for (const choice of allChoices()) {
      expect(requirementKeys(choice.requiredInfrastructure), choice.id).toEqual(
        [...(EXPECTED_CHOICE_INFRA[choice.id] ?? [])].sort()
      );
    }
    for (const option of allOptions()) {
      expect(requirementKeys(option.requiredInfrastructure), option.id).toEqual(
        [...(EXPECTED_OPTION_INFRA[option.id] ?? [])].sort()
      );
    }
  });

  it('references only buildable Mercury components', () => {
    const componentIds = new Set(mercuryComponents.map((component) => component.id));
    const requirements = [...allChoices(), ...allOptions()].flatMap(
      (action) => action.requiredInfrastructure ?? []
    );
    expect(
      requirements.filter((requirement) => !componentIds.has(requirement.componentId))
    ).toEqual([]);
  });

  it('exposes every buildable component at a destination where authored content requires it', () => {
    const requirements = [...allChoices(), ...allOptions()].flatMap(
      (action) => action.requiredInfrastructure ?? []
    );
    const eligibleIds = new Set<string>();
    venusColonization.cloudSettlements.componentIds.forEach((componentId) =>
      eligibleIds.add(componentId)
    );
    for (const destination of mercuryDestinations) {
      destination.requiredComponentIds?.forEach((componentId) => eligibleIds.add(componentId));
      requirements
        .filter((requirement) => requirement.targetId === destination.id)
        .forEach((requirement) => eligibleIds.add(requirement.componentId));
      const phases =
        destination.id === 'mars' || destination.id === 'venus' ? bioPhases[destination.id] : [];
      phases
        .flatMap((phase) => phase.requiresComponents)
        .forEach((componentId) => eligibleIds.add(componentId));
    }
    expect(
      mercuryComponents
        .filter((component) => component.projectOnly === undefined)
        .map((component) => component.id)
        .filter((componentId) => !eligibleIds.has(componentId))
    ).toEqual([]);
    expect(mercuryComponents.some((component) => component.id === 'precipitationEngine')).toBe(
      true
    );
  });

  it('requires receiver skyhooks for guided interplanetary cargo streams', () => {
    expect(
      requirementKeys(
        terraforming.planets.mars.phases
          .flatMap((phase) => phase.choices)
          .find((choice) => choice.id === 'mars_p2_venus_export')?.requiredInfrastructure
      )
    ).toEqual(['dyson_energy_relay@venus', 'mass_driver@venus', 'skyhook@mars']);
    expect(
      [...allChoices(), ...allOptions()]
        .flatMap((action) => action.requiredInfrastructure ?? [])
        .some((requirement) => requirement.componentId === 'skyhook')
    ).toBe(true);
  });
});
