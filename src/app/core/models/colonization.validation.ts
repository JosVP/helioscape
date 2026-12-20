import type {
  ColonizationPlanetDefinition, ColonizationSharedData, ColonizationUnlockRequirement,
} from './colonization.model';
import type { TerraformingData, TerraformingPlanetData } from './terraforming.model';
import { validateRegionProjections } from './colonization-projection.validation';
import { validateColonizationShared } from './colonization-config.validation';
import { validatePlanetIdentity } from './colonization-identity.validation';
import { validateConnectedGraph } from './colonization-connectivity.validation';
import { isCloudSettlementPopulationConfig } from './colonization-cloud-population.validation';

const SURFACE_CHARACTERS = new Set([
  'industrial', 'agricultural', 'dense', 'transport', 'protected_edge',
]);

export function validateColonizationData(shared: ColonizationSharedData,
  planets: readonly ColonizationPlanetDefinition[], terraforming: TerraformingData,
  researchIds?: ReadonlySet<string>, cultureEventIds?: ReadonlySet<string>): void {
  const errors: string[] = [];
  validateColonizationShared(shared, errors);
  const regionIds = new Set<string>();
  const policyIds = new Set<string>();
  const planetIds = new Set<string>();
  const settlementIds = new Set<string>();
  for (const planet of planets) {
    if (planetIds.has(planet.planetId)) errors.push(`duplicate colonization planet "${planet.planetId}"`);
    planetIds.add(planet.planetId);
    const terraformingPlanet = terraforming.planets[planet.planetId];
    validatePlanet(planet, terraformingPlanet, regionIds, policyIds, settlementIds, errors,
      researchIds, cultureEventIds);
  }
  if (errors.length > 0) throw new Error(`Colonization data invalid:\n- ${errors.join('\n- ')}`);
}

function validatePlanet(planet: ColonizationPlanetDefinition,
  terraforming: TerraformingPlanetData | undefined, allRegions: Set<string>, allPolicies: Set<string>,
  allSettlements: Set<string>, errors: string[], researchIds?: ReadonlySet<string>,
  cultureEventIds?: ReadonlySet<string>): void {
  if (!terraforming) {
    errors.push(`planet "${planet.planetId}" has no terraforming data`);
    return;
  }
  if (planet.lockedReason.trim().length === 0) {
    errors.push(`planet "${planet.planetId}" has invalid locked reason`);
  }
  const localRegions = new Set(planet.regions.map((region) => region.id));
  validatePlanetIdentity(planet, localRegions, errors, cultureEventIds);
  validateCloudSettlements(planet, terraforming, errors, researchIds);
  for (const region of planet.regions) {
    if (region.planetId !== planet.planetId) {
      errors.push(`region "${region.id}" has wrong planet "${region.planetId}"`);
    }
    if (allRegions.has(region.id)) errors.push(`duplicate region id "${region.id}"`);
    allRegions.add(region.id);
    if (!Number.isFinite(region.center.latitude) || region.center.latitude < -90 ||
        region.center.latitude > 90 || !Number.isFinite(region.center.longitude) ||
        region.center.longitude < -180 || region.center.longitude > 180) {
      errors.push(`region "${region.id}" has invalid coordinates`);
    }
    if (!Number.isFinite(region.foundingCostMultiplier) || region.foundingCostMultiplier <= 0 ||
        !Number.isFinite(region.establishmentDurationMultiplier) ||
        region.establishmentDurationMultiplier <= 0 ||
        region.currentValueLabel.trim().length === 0 || region.futureValueLabel.trim().length === 0) {
      errors.push(`region "${region.id}" has invalid founding tuning or labels`);
    }
    const bounds = region.surfaceVisual.bounds;
    if (!Number.isFinite(bounds.latitudeRadiusDegrees) || bounds.latitudeRadiusDegrees <= 0 ||
        bounds.latitudeRadiusDegrees > 30 || !Number.isFinite(bounds.longitudeRadiusDegrees) ||
        bounds.longitudeRadiusDegrees <= 0 || bounds.longitudeRadiusDegrees > 30 ||
        !Number.isFinite(bounds.rotationDegrees)) {
      errors.push(`region "${region.id}" has invalid surface visual bounds`);
    }
    if (region.surfaceVisual.characterOverlays.some((character) =>
      !SURFACE_CHARACTERS.has(character)) ||
      region.surfaceVisual.characterOverlays.length === 0 ||
      new Set(region.surfaceVisual.characterOverlays).size !==
        region.surfaceVisual.characterOverlays.length ||
      !['standard', 'protected_edge'].includes(region.surfaceVisual.conservationState) ||
      (region.surfaceVisual.conservationState === 'protected_edge' &&
        !region.surfaceVisual.characterOverlays.includes('protected_edge'))) {
      errors.push(`region "${region.id}" has invalid surface visual character`);
    }
    for (const neighbor of region.neighborRegionIds) {
      if (neighbor === region.id || region.neighborRegionIds.indexOf(neighbor) !==
        region.neighborRegionIds.lastIndexOf(neighbor)) {
        errors.push(`region "${region.id}" has invalid repeated or self adjacency`);
      }
      if (!localRegions.has(neighbor)) errors.push(`region "${region.id}" has unknown neighbor "${neighbor}"`);
      const reverse = planet.regions.find((item) => item.id === neighbor);
      if (reverse && !reverse.neighborRegionIds.includes(region.id)) {
        errors.push(`adjacency is not symmetric between "${region.id}" and "${neighbor}"`);
      }
    }
    validateRegionProjections(region, terraforming, errors);
  }
  validateConnectedGraph(planet, errors);
  for (const policy of planet.unlockPolicies) {
    if (allPolicies.has(policy.id)) errors.push(`duplicate unlock policy id "${policy.id}"`);
    allPolicies.add(policy.id);
    policy.requirements.forEach((requirement) =>
      validateRequirement(requirement, terraforming, policy.id, errors, researchIds));
  }
  for (const settlement of planet.startingSettlements) {
    if (allSettlements.has(settlement.id)) errors.push(`duplicate settlement id "${settlement.id}"`);
    allSettlements.add(settlement.id);
    if (!Number.isSafeInteger(settlement.population) || settlement.population < 0) {
      errors.push(`settlement "${settlement.id}" has invalid population`);
    }
    if (settlement.kind === 'ordinary') {
      if (!localRegions.has(settlement.regionId)) {
        errors.push(`settlement "${settlement.id}" has unknown region "${settlement.regionId}"`);
      }
      if (planet.planetId === 'mars' && settlement.environment !== 'surface') {
        errors.push(`Mars settlement "${settlement.id}" must use the surface environment`);
      }
      if (settlement.environment === 'underwater' && settlement.primaryFocus === 'mining') {
        errors.push(`underwater settlement "${settlement.id}" cannot use mining focus`);
      }
    } else if (planet.planetId !== 'venus') {
      errors.push(`cloud settlement "${settlement.id}" can only be authored on Venus`);
    }
  }
}

function validateCloudSettlements(planet: ColonizationPlanetDefinition,
  terraforming: TerraformingPlanetData, errors: string[],
  researchIds?: ReadonlySet<string>): void {
  const config = planet.cloudSettlements;
  if (planet.planetId !== 'venus' && config) {
    errors.push(`planet "${planet.planetId}" cannot define sky settlements`);
    return;
  }
  if (planet.planetId === 'venus' && !config) {
    errors.push('Venus cloud-settlement configuration missing');
    return;
  }
  if (!config) return;
  const action = terraforming.alwaysAvailable.find((item) => item.id === config.capabilityActionId);
  if (action?.effect !== 'venus_add_cloud_settlement' || config.maximumSettlements < 1 ||
      config.componentIds.length !== 3 || new Set(config.componentIds).size !== 3 ||
      config.power.lifeSupportGw <= 0 || config.power.activeLiftGw <= 0 ||
      config.altitude.initialKm <= config.altitude.minimumNaturalKm ||
      config.altitude.descentStartPhaseProgress < 0 || config.altitude.descentEndPhaseProgress > 1 ||
      config.altitude.descentStartPhaseProgress >= config.altitude.descentEndPhaseProgress) {
    errors.push('Venus cloud-settlement capability, limits, power, components, or altitude tuning invalid');
  }
  const paths = new Set(config.transitionCapabilities.map((item) => item.path));
  const choiceIds = getChoiceIds(terraforming);
  const invalidCapability = config.transitionCapabilities.some((item) =>
    item.id.trim().length === 0 || item.displayName.trim().length === 0 ||
    item.durationYears < 0 || item.minimumOceanCoveragePercent < 0 ||
    item.minimumHabitabilityStars < 0 || item.minimumHabitabilityStars > 5 ||
    Object.values(item.cost).some((value) => value < 0 || !Number.isFinite(value)) ||
    item.requiredChoiceIds.some((id) => !choiceIds.has(id)) ||
    (researchIds !== undefined && item.requiredTechIds.some((id) => !researchIds.has(id))));
  if (!isCloudSettlementPopulationConfig(config.population) ||
      config.transitionCapabilities.length !== 3 || paths.size !== 3 ||
      !paths.has('terrestrial') || !paths.has('marine') || !paths.has('remain_aloft') ||
      invalidCapability) {
    errors.push('Venus transition capabilities are incomplete or invalid');
  }
}

function validateRequirement(requirement: ColonizationUnlockRequirement,
  terraforming: TerraformingPlanetData, policyId: string, errors: string[],
  researchIds?: ReadonlySet<string>): void {
  const phaseIds = getPhaseIds(terraforming);
  const choiceIds = getChoiceIds(terraforming);
  if (requirement.type === 'phase_progress' && (!phaseIds.has(requirement.phaseId) ||
      requirement.minimum < 0 || requirement.minimum > 1)) {
    errors.push(`policy "${policyId}" has invalid phase progress requirement`);
  }
  if (requirement.type === 'choice_active' && !choiceIds.has(requirement.choiceId)) {
    errors.push(`policy "${policyId}" has unknown choice "${requirement.choiceId}"`);
  }
  if (requirement.type === 'tech_completed' && (requirement.techId.trim().length === 0 ||
      researchIds !== undefined && !researchIds.has(requirement.techId))) {
    errors.push(`policy "${policyId}" has unknown research "${requirement.techId}"`);
  }
  if (requirement.type === 'always_available_active' &&
      !terraforming.alwaysAvailable.some(option => option.id === requirement.optionId)) {
    errors.push(`policy "${policyId}" has unknown always-available option "${requirement.optionId}"`);
  }
}

function getPhaseIds(data: TerraformingPlanetData): Set<string> {
  return new Set([...(data.openingDecision ? [data.openingDecision.id] : []),
    ...data.phases.map((phase) => phase.id)]);
}

function getChoiceIds(data: TerraformingPlanetData): Set<string> {
  return new Set([...(data.openingDecision?.choices ?? []), ...data.phases.flatMap((phase) => phase.choices)]
    .map((choice) => choice.id));
}
