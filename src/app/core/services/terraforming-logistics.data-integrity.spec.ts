import type {
  AlwaysAvailableOption,
  TerraformingChoiceDefinition,
  TerraformingData,
  TerraformingInfrastructureRequirement,
} from '@app/core/models';
import { describe, expect, it } from 'vitest';
import mercuryComponents from '../../../../public/data/mercury-components.json';
import terraformingJson from '../../../../public/data/terraforming.json';

const terraforming = terraformingJson as TerraformingData;

const EXPECTED_CHOICE_INFRA: Readonly<Record<string, readonly string[]>> = {
  mars_p1_orbital_lasers: ['orbital_laser@mars'],
  mars_p2_titan_nitrogen: ['dyson_energy_relay@titan', 'mass_driver@titan'],
  mars_p2_venus_export: ['dyson_energy_relay@venus', 'mass_driver@venus'],
  mars_p2_regolith_extraction: ['dyson_energy_relay@mars'],
  mars_p3_l1_shield: ['dyson_energy_relay@mars'],
  mars_p3_equatorial_ring: ['dyson_energy_relay@mars'],
  venus_p2_co2_tank_depot: ['dyson_energy_relay@venus', 'mass_driver@venus'],
  venus_p3a_terminator_rail: ['colony@venus', 'fusion_backup_reactor@venus'],
  venus_p3a_stationary_infrastructure: ['colony@venus', 'fusion_backup_reactor@venus'],
};

const EXPECTED_OPTION_INFRA: Readonly<Record<string, readonly string[]>> = {
  mars_aa_relocate_icy_moon: ['dyson_energy_relay@jovian_moon', 'mass_driver@jovian_moon'],
  mars_aa_magnetic_protection: ['dyson_energy_relay@mars'],
  mars_aa_sggf: ['dyson_energy_relay@mars'],
  mars_aa_laser_redeploy_titan: ['orbital_laser@mars'],
  venus_aa_relocate_icy_moon: ['dyson_energy_relay@jovian_moon', 'mass_driver@jovian_moon'],
  venus_aa_export_nitrogen_to_mars: ['dyson_energy_relay@venus', 'mass_driver@venus'],
  venus_aa_daynight_mirrors: ['dyson_energy_relay@venus'],
};

function requirementKeys(
  requirements: readonly TerraformingInfrastructureRequirement[] | undefined,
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
  it('matches the audited infrastructure requirements for every choice and option', () => {
    for (const choice of allChoices()) {
      expect(requirementKeys(choice.requiredInfrastructure), choice.id)
        .toEqual([...(EXPECTED_CHOICE_INFRA[choice.id] ?? [])].sort());
    }
    for (const option of allOptions()) {
      expect(requirementKeys(option.requiredInfrastructure), option.id)
        .toEqual([...(EXPECTED_OPTION_INFRA[option.id] ?? [])].sort());
    }
  });

  it('references only buildable Mercury components', () => {
    const componentIds = new Set(mercuryComponents.map((component) => component.id));
    const requirements = [...allChoices(), ...allOptions()]
      .flatMap((action) => action.requiredInfrastructure ?? []);
    expect(requirements.filter((requirement) => !componentIds.has(requirement.componentId)))
      .toEqual([]);
  });

  it('uses source launch and atmospheric delivery without receiver skyhooks', () => {
    expect(requirementKeys(terraforming.planets.mars.phases
      .flatMap((phase) => phase.choices)
      .find((choice) => choice.id === 'mars_p2_venus_export')?.requiredInfrastructure))
      .toEqual(['dyson_energy_relay@venus', 'mass_driver@venus']);
    expect([...allChoices(), ...allOptions()]
      .flatMap((action) => action.requiredInfrastructure ?? [])
      .some((requirement) => requirement.componentId === 'skyhook')).toBe(false);
  });
});
