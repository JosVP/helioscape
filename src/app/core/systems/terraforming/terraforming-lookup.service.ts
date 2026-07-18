import { Injectable, inject } from '@angular/core';
import type {
  AsteroidWaterConfig,
  DysonShadeConfig,
  PendingPhaseEvent,
  PhysicalConditionTargets,
  PlanetTerraformingState,
  TerraformingPhase,
  TerraformingPlanetId,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';

@Injectable({ providedIn: 'root' })
export class TerraformingLookupService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);

  findPhaseForChoice(planetId: string, choiceId: string): string | null {
    try {
      const planetData = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId);
      if (planetData.openingDecision?.choices.some((choice) => choice.id === choiceId)) {
        return planetData.openingDecision.id;
      }
      return planetData.phases.find((phase) => phase.choices.some((choice) => choice.id === choiceId))?.id ?? null;
    } catch {
      return null;
    }
  }

  getPhaseData(planetId: string, phaseId: string): TerraformingPhase | null {
    try {
      const planetData = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId);
      if (planetData.openingDecision?.id === phaseId) return planetData.openingDecision;
      return planetData.phases.find((phase) => phase.id === phaseId) ?? null;
    } catch {
      return null;
    }
  }

  getPreviousPhaseData(planetId: string, currentOrder: number): TerraformingPhase | null {
    try {
      const planetData = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId);
      return planetData.phases
        .slice()
        .sort((a, b) => b.order - a.order)
        .find((phase) => phase.order < currentOrder) ?? null;
    } catch {
      return null;
    }
  }

  getPreviousConditionTargets(
    planetId: string,
    phaseData: TerraformingPhase,
    variant: 'default' | 'wild_venus' | 'europa_impact',
  ): PhysicalConditionTargets {
    const previousPhaseData = this.getPreviousPhaseData(planetId, phaseData.order);
    const previousTargets = previousPhaseData
      ? (previousPhaseData.conditionTargets[variant] ?? previousPhaseData.conditionTargets['default'])
      : null;
    if (previousTargets) return previousTargets;

    const planet = this.gameState.planets()[planetId];
    const currentTargets = phaseData.conditionTargets[variant] ?? phaseData.conditionTargets['default'] ?? {
      temperatureCelsius: planet?.temperatureCelsius ?? 0,
      pressureAtm: planet?.atmospherePressure ?? 0,
      oceanCoveragePercent: planet?.waterCoveragePercent ?? 0,
      o2Percent: planet?.oxygenPercent ?? 0,
      co2Percent: 0,
      n2Percent: 0,
      solarDayEarthDays: planet?.solarDayEarthDays ?? 1,
    };

    return {
      temperatureCelsius: planet?.temperatureCelsius ?? currentTargets.temperatureCelsius,
      pressureAtm: planet?.atmospherePressure ?? currentTargets.pressureAtm,
      oceanCoveragePercent: planet?.waterCoveragePercent ?? currentTargets.oceanCoveragePercent,
      o2Percent: planet?.oxygenPercent ?? currentTargets.o2Percent,
      co2Percent: currentTargets.co2Percent,
      n2Percent: currentTargets.n2Percent,
      solarDayEarthDays: planet?.solarDayEarthDays ?? currentTargets.solarDayEarthDays,
    };
  }

  resolveVariant(tf: PlanetTerraformingState): 'default' | 'wild_venus' | 'europa_impact' {
    if (tf.venusOpeningDecision === 'europa_impact') return 'europa_impact';
    if (tf.venusOpeningDecision === 'wild') return 'wild_venus';
    return 'default';
  }

  collectAllCrossPlanetFlags(): Set<string> {
    const flags = new Set<string>();
    for (const tf of Object.values(this.gameState.terraforming())) {
      for (const flag of tf.crossPlanetFlagsSet) flags.add(flag);
    }
    return flags;
  }

  isPhaseActive(tf: PlanetTerraformingState, phaseData: TerraformingPhase): boolean {
    return !(phaseData.requiresChoice ?? false) ||
      phaseData.choices.some((choice) => tf.activeChoiceIds.includes(choice.id));
  }

  getPendingEventDefinition(planetId: string, pending: PendingPhaseEvent) {
    return this.getPhaseData(planetId, pending.phaseId)?.events.find((event) => event.id === pending.eventId) ?? null;
  }

  getDysonShadeConfig(planetId: string): DysonShadeConfig | null {
    try {
      const planetData = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId);
      for (const phase of planetData.phases) {
        for (const choice of phase.choices) {
          if (choice.dysonShadeConfig) return choice.dysonShadeConfig;
        }
      }
    } catch {}
    return null;
  }

  getAsteroidWaterConfig(planetId: string): AsteroidWaterConfig | null {
    try {
      const planetData = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId);
      const tf = this.gameState.terraforming()[planetId];
      for (const phase of planetData.phases) {
        for (const choice of phase.choices) {
          if (choice.asteroidWaterConfig && tf?.activeChoiceIds.includes(choice.id)) return choice.asteroidWaterConfig;
        }
      }
      for (const phase of planetData.phases) {
        for (const choice of phase.choices) {
          if (choice.asteroidWaterConfig) return choice.asteroidWaterConfig;
        }
      }
    } catch {}
    return null;
  }
}
