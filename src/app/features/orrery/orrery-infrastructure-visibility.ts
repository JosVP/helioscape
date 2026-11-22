import type {
  EuropaImpactMissionState,
  OrreryInfrastructurePreset,
  PlanetBioState,
  PlanetTerraformingState,
} from '@app/core/models';

export interface OrreryInfrastructureSnapshot {
  readonly terraforming: Readonly<Record<string, PlanetTerraformingState>>;
  readonly earthFlags: Readonly<Record<string, boolean>>;
  readonly bioPhases: Readonly<Record<string, PlanetBioState>>;
}

export function isOrreryInfrastructureActive(
  preset: OrreryInfrastructurePreset,
  snapshot: OrreryInfrastructureSnapshot
): boolean {
  const terraforming = snapshot.terraforming[preset.anchorId];
  const activeActionIds = [
    ...(terraforming?.activeChoiceIds ?? []),
    ...(terraforming?.activeAlwaysAvailableIds ?? []),
  ];
  if (preset.deactivatedByActionIds?.some((id) => activeActionIds.includes(id))) return false;
  const activation = preset.activation;
  if (activation.type === 'choice') {
    return activeActionIds.includes(activation.id);
  }
  if (activation.type === 'infrastructure') {
    const key = `terraforming_infrastructure:${preset.anchorId}:${activation.componentId}`;
    return snapshot.earthFlags[key] === true;
  }
  if (activation.type === 'infrastructure-all') {
    return activation.componentIds.every((componentId) => {
      const key = `terraforming_infrastructure:${preset.anchorId}:${componentId}`;
      return snapshot.earthFlags[key] === true;
    });
  }
  const bio = snapshot.bioPhases[preset.anchorId];
  const value = bio?.[activation.field];
  const isBuilt = typeof value === 'boolean' ? value : typeof value === 'number' && value > 0;
  return (
    isBuilt &&
    activation.activePhaseIndexes.includes(bio?.currentPhaseIndex ?? -1) &&
    bio?.phases[bio.currentPhaseIndex]?.status === 'running'
  );
}

export function isMarsLaserWarmingActive(snapshot: OrreryInfrastructureSnapshot): boolean {
  const mars = snapshot.terraforming['mars'];
  return (
    mars?.currentPhaseId === 'mars_phase_1_warming' &&
    mars.activeChoiceIds.includes('mars_p1_orbital_lasers')
  );
}

export function getEuropaDebrisHaloOpacity(
  currentGameYear: number,
  mission: EuropaImpactMissionState
): number {
  if (mission.status !== 'destroyed' || mission.arrivalYear === null) return 0;
  const yearsSinceImpact = currentGameYear - mission.arrivalYear;
  if (yearsSinceImpact < 0 || yearsSinceImpact >= 100) return 0;
  if (yearsSinceImpact <= 50) return 1;
  return 1 - (yearsSinceImpact - 50) / 50;
}
