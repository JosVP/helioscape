import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type {
  PlanetDossierData,
  PlanetProjectData,
  PlanetState,
  TerraformingPhase,
  TerraformingPlanetId,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';

interface PlanetStatView {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly level: number;
}

interface PlanetProjectView extends PlanetProjectData {
  readonly etaYear: number;
}

@Component({
  selector: 'app-planet-overview',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe],
  templateUrl: './overview.component.html',
  styleUrl: './overview.component.scss',
})
export class PlanetOverviewComponent {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);

  readonly planetId = input.required<string>();
  readonly planet = computed(() => this.gameState.planets()[this.planetId()] ?? null);
  readonly planetData = computed(() => {
    try {
      return this.data.getPlanet(this.planetId());
    } catch {
      return null;
    }
  });
  readonly dossier = computed(() => this.planetData()?.dossier ?? null);
  readonly stageIndex = computed(() => {
    const dossier = this.dossier();
    const planet = this.planet();
    if (!dossier || !planet) return 0;
    return this.planetId() === 'earth'
      ? dossier.terraformingStage
      : Math.min(dossier.stageLabels.length - 1, planet.terraformingPhase);
  });
  readonly habitability = computed(() => this.getHabitability(this.planet(), this.dossier()));
  readonly habitabilityLabel = computed(() => {
    const score = this.habitability();
    if (score >= 85) return 'Flourishing';
    if (score >= 60) return 'Habitable';
    if (score >= 30) return 'Marginal';
    return 'Hostile';
  });
  readonly nextMilestone = computed(() => {
    const planet = this.planet();
    const data = this.planetData();
    if (!planet || !data) return this.dossier()?.nextMilestone ?? 'Survey pending';
    return data.phases[planet.terraformingPhase + 1]?.displayName
      ?? this.dossier()?.nextMilestone
      ?? 'Stable civilisation';
  });
  readonly stats = computed(() => this.buildStats(this.planet(), this.dossier()));
  readonly project = computed(() => this.buildProject());

  private getHabitability(planet: PlanetState | null, dossier: PlanetDossierData | null): number {
    if (!planet) return 0;
    const temperature = Math.max(0, 1 - Math.abs(planet.temperatureCelsius - 18) / 90);
    const pressure = Math.max(0, 1 - Math.abs(Math.log10(Math.max(planet.atmospherePressure, 0.001))) / 2);
    const oxygen = Math.min(1, (planet.oxygenPercent ?? 0) / 20);
    const water = Math.min(1, (planet.waterCoveragePercent ?? 0) / 50);
    const magnetic = Math.min(1, (dossier?.magneticFieldPercent ?? 0) / 100);
    return Math.round((temperature * 0.25 + pressure * 0.25 + oxygen * 0.2
      + water * 0.15 + magnetic * 0.15) * 100);
  }

  private buildStats(
    planet: PlanetState | null,
    dossier: PlanetDossierData | null,
  ): PlanetStatView[] {
    if (!planet) return [];
    const population = planet.population >= 1e9
      ? `${(planet.population / 1e9).toFixed(1)}B`
      : planet.population >= 1e6
        ? `${(planet.population / 1e6).toFixed(1)}M`
        : planet.population.toLocaleString();
    return [
      this.stat('co2', 'CO₂', `${(planet.carbonDioxidePercent ?? 0).toFixed(2)}%`,
        Math.min(1, (planet.carbonDioxidePercent ?? 0) / 10)),
      this.stat('nitrogen', 'Nitrogen', `${(planet.nitrogenPercent ?? 0).toFixed(1)}%`,
        Math.min(1, (planet.nitrogenPercent ?? 0) / 78)),
      this.stat('gravity', 'Gravity', `${(dossier?.gravityEarthG ?? 0).toFixed(2)}g`,
        Math.min(1, dossier?.gravityEarthG ?? 0)),
      this.stat('day', 'Solar day', `${(planet.solarDayEarthDays ?? 0).toFixed(1)}d`,
        1 / Math.max(1, Math.min(30, planet.solarDayEarthDays ?? 1))),
      this.stat('wind', 'Wind speed', `${(planet.windSpeedKmh ?? 0).toFixed(0)} km/h`,
        Math.min(1, (planet.windSpeedKmh ?? 0) / 360)),
      this.stat('population', 'Population', population, Math.min(1, planet.population / 8e9)),
    ];
  }

  private stat(id: string, label: string, value: string, level: number): PlanetStatView {
    return { id, label, value, level: Math.max(0.02, level) };
  }

  private buildProject(): PlanetProjectView | null {
    const fallback = this.dossier()?.currentProject;
    const activePhase = this.getActiveTerraformingPhase();
    const tf = this.gameState.terraforming()[this.planetId()];
    if (activePhase && tf) {
      const elapsed = Math.max(0, this.gameState.gameYear() - tf.phaseStartYear);
      const progressPercent = tf.effectivePhaseDuration > 0
        ? Math.min(100, Math.round(elapsed / tf.effectivePhaseDuration * 100))
        : 100;
      return {
        name: activePhase.name,
        description: activePhase.narratorDescription,
        progressPercent,
        remainingYears: Math.max(0, tf.effectivePhaseDuration - elapsed),
        energyGw: fallback?.energyGw ?? 0,
        etaYear: tf.phaseStartYear + tf.effectivePhaseDuration,
      };
    }
    return fallback ? { ...fallback, etaYear: this.gameState.gameYear() + fallback.remainingYears } : null;
  }

  private getActiveTerraformingPhase(): TerraformingPhase | null {
    const id = this.planetId();
    if (id !== 'mars' && id !== 'venus') return null;
    const phaseId = this.gameState.terraforming()[id]?.currentPhaseId;
    if (!phaseId) return null;
    try {
      return this.data.getTerraformingPlanet(id as TerraformingPlanetId)
        .phases.find((phase) => phase.id === phaseId) ?? null;
    } catch {
      return null;
    }
  }
}
