import type { AsteroidWaterConfig, TerraformingChoiceDefinition } from '@app/core/models';
import { isImpactMoonUnavailable } from '@app/core/models';
import type { GameStateService } from '@app/core/services/game-state.service';
import { remainingControlledWater } from '@app/core/services/game-state/controlled-water-state.facade';
import { availableControlledWaterCaps } from './terraforming-controlled-water';
import type { DataService } from '@app/core/services/data.service';
import { controlledWaterSiteBlocker } from './controlled-water-site-safety';

export function getExportBlocker(
  state: GameStateService, planetId: string, choice: TerraformingChoiceDefinition,
  waterConfig?: AsteroidWaterConfig | null,
  data?: DataService,
): string | null {
  const config = choice.jovianExportConfig;
  if (!config) return null;
  if (config.destination !== planetId) return 'Export destination does not match this planet';
  const destination = state.terraforming()[planetId];
  if (!destination) return 'Terraforming state not initialised';
  if (data) {
    const safety = controlledWaterSiteBlocker(data, state.colonization(), planetId);
    if (safety) return safety;
  }
  if (planetId === 'venus' && destination.venusOpeningDecision !== 'wild') {
    return 'Venus can import water only on the Wild Venus path';
  }
  if (isImpactMoonUnavailable(config.source, state.europaImpactMission(),
    state.terraforming()['venus']?.venusOpeningDecision, state.europaState().impacted)) {
    return `${config.source[0].toUpperCase()}${config.source.slice(1)} is committed to impact and cannot export water`;
  }
  const assigned = state.jovianExportNetworks()[config.source].destination;
  if (assigned !== null && assigned !== planetId) {
    return `${config.source} export is already assigned to ${assigned}`;
  }
  if (destination.controlledWater && remainingControlledWater(
    destination.waterLevelKm3, destination.controlledWater, destination.asteroidDeliveries,
  ) === 0) return 'All available water capacity is already filled or reserved';
  if (!destination.controlledWater && waterConfig === null) {
    return 'Controlled water configuration is unavailable';
  }
  if (!destination.controlledWater && waterConfig) {
    const coverage = state.planets()[planetId]?.waterCoveragePercent;
    if (coverage === undefined || !availableControlledWaterCaps(waterConfig, coverage)) {
      return 'Current ocean coverage leaves no room for controlled imports';
    }
  }
  return null;
}
