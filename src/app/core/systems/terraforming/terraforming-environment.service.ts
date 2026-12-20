import { Injectable, inject } from '@angular/core';
import type {
  PhysicalConditionField,
  PhysicalConditionTargets,
  PlanetEnvironmentPatch,
  PlanetTerraformingState,
  TerraformingPhase,
} from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { clamp, lerp } from '@app/shared/utils/math.utils';
import { TerraformingLookupService } from './terraforming-lookup.service';

/**
 * Owns translation between terraforming programmes and canonical planet data.
 * A phase may mutate only fields listed in its conditionEffectFields array.
 */
@Injectable({ providedIn: 'root' })
export class TerraformingEnvironmentService {
  private readonly gameState = inject(GameStateService);
  private readonly lookup = inject(TerraformingLookupService);

  getConditions(planetId: string): PhysicalConditionTargets | null {
    const planet = this.gameState.planets()[planetId];
    if (!planet) return null;
    return {
      temperatureCelsius: planet.temperatureCelsius,
      pressureAtm: planet.atmospherePressure,
      oceanCoveragePercent: planet.waterCoveragePercent ?? 0,
      o2Percent: planet.oxygenPercent ?? 0,
      co2Percent: planet.carbonDioxidePercent ?? 0,
      n2Percent: planet.nitrogenPercent ?? 0,
      solarDayEarthDays: planet.solarDayEarthDays ?? 1,
    };
  }

  applyPhase(
    planetId: string,
    phase: TerraformingPhase,
    state: PlanetTerraformingState,
    year: number,
  ): void {
    const fields = phase.conditionEffectFields ?? [];
    if (fields.length === 0) return;

    const variant = this.lookup.resolveVariant(state);
    const target = phase.conditionTargets[variant] ?? phase.conditionTargets['default'];
    const start = state.phaseStartConditions ?? this.getConditions(planetId);
    if (!target || !start) return;

    const progress = clamp((year - state.phaseStartYear) / state.effectivePhaseDuration, 0, 1);
    const patch: PlanetEnvironmentPatch = {};
    for (const field of fields) {
      if (field === 'oceanCoveragePercent' &&
        (state.controlledWater || planetId === 'venus' && state.venusOpeningDecision === 'europa_impact')) continue;
      this.applyField(patch, field, start, target, progress);
    }
    this.gameState.updatePlanetEnvironment(planetId, patch);
  }

  private applyField(
    patch: PlanetEnvironmentPatch,
    field: PhysicalConditionField,
    start: PhysicalConditionTargets,
    target: PhysicalConditionTargets,
    progress: number,
  ): void {
    switch (field) {
      case 'temperatureCelsius':
        patch.temperatureCelsius = lerp(start.temperatureCelsius, target.temperatureCelsius, progress);
        break;
      case 'pressureAtm':
        patch.atmospherePressure = lerp(start.pressureAtm, target.pressureAtm, progress);
        break;
      case 'oceanCoveragePercent':
        patch.waterCoveragePercent = lerp(
          start.oceanCoveragePercent, target.oceanCoveragePercent, progress);
        break;
      case 'o2Percent':
        patch.oxygenPercent = lerp(start.o2Percent, target.o2Percent, progress);
        break;
      case 'co2Percent':
        patch.carbonDioxidePercent = lerp(start.co2Percent, target.co2Percent, progress);
        break;
      case 'n2Percent':
        patch.nitrogenPercent = lerp(start.n2Percent, target.n2Percent, progress);
        break;
    }
  }
}
