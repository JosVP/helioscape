import { Injectable, inject } from '@angular/core';
import type {
  PlanetVisualParams, VisualTargetSet,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { clamp, lerp, lerpColor } from '@app/shared/utils/math.utils';
import { TerraformingLookupService } from './terraforming-lookup.service';

/** Derives renderer values from canonical planet data plus cosmetic phase targets. */
@Injectable({ providedIn: 'root' })
export class TerraformingVisualService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly lookup = inject(TerraformingLookupService);

  compute(planetId: string, year: number): Partial<PlanetVisualParams> | null {
    const state = this.gameState.terraforming()[planetId];
    const phase = state ? this.lookup.getPhaseData(planetId, state.currentPhaseId) : null;
    const planet = this.gameState.planets()[planetId];
    if (!state || !phase || !planet) return null;

    const variant = this.lookup.resolveVariant(state);
    const target: VisualTargetSet = phase.visualTargets[variant] ??
      phase.visualTargets['default'] ?? {};
    const previousPhase = this.lookup.getPreviousPhaseData(planetId, phase.order, variant);
    const previous: VisualTargetSet = previousPhase
      ? (previousPhase.visualTargets[variant] ?? previousPhase.visualTargets['default'] ?? {})
      : {};
    const phaseActive = this.lookup.isPhaseActive(state, phase);
    const progress = !phaseActive || state.effectivePhaseDuration <= 0 ? 0 :
      clamp((year - state.phaseStartYear) / state.effectivePhaseDuration, 0, 1);
    const waterCoverage = planet.waterCoveragePercent ?? 0;
    const vegetationCoverage = planet.vegetationCoveragePercent ?? 0;
    const solarDay = Math.max(0.01, planet.solarDayEarthDays ?? 1);

    const result: Partial<PlanetVisualParams> = {
      waterGrowthRadius: waterCoverage / 100,
      waterOpacity: waterCoverage > 0 ? 1 : 0,
      greenGrowthRadius: vegetationCoverage / 100,
      greenOpacity: vegetationCoverage > 0 ? 1 : 0,
      lavaOpacity: lerp(previous.lavaOpacity ?? 0, target.lavaOpacity ?? 0, progress),
      lavaHueShift: lerp(previous.lavaHueShift ?? 0, target.lavaHueShift ?? 0, progress),
      cloudOpacity: lerp(previous.cloudOpacity ?? 0, target.cloudOpacity ?? 0, progress),
      atmosphereDensity: 1 - Math.exp(-Math.max(0, planet.atmospherePressure)),
      cloudRotationSpeed: lerp(
        previous.cloudRotationSpeed ?? 0, target.cloudRotationSpeed ?? 0, progress),
      axisSpinSpeed: 1 / solarDay,
      axisRotationDirection: 'prograde',
    };
    if (previous.atmosphereColor || target.atmosphereColor) {
      const defaultColor = this.data.getPlanet(planetId).initialState.atmosphereColor;
      const previousColor = previous.atmosphereColor ?? defaultColor;
      const targetColor = target.atmosphereColor ?? previousColor;
      result.atmosphereColor = lerpColor(
        previousColor,
        targetColor,
        progress,
      );
    }
    return result;
  }
}
