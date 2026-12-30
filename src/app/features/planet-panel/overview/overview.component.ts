import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import type { PlanetDossierData, PlanetState } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import type { ColonizationPanelPreparation } from '../colonization/colonization-preparation.model';
import { ColonizationEconomyReadComponent } from '../colonization/colonization-economy-read.component';
import { ColonizationCivilizationChecklistComponent } from '../colonization/colonization-civilization-checklist.component';
import { getCoherentColonizationPreparation } from '../colonization/colonization-preparation-guard';
import { ColonizationLiveEconomyService } from '../colonization/colonization-live-economy.service';
import { PlanetResearchOutpostsComponent } from './planet-research-outposts.component';
import { isOuterResearchOutpostPlanetId } from '@app/core/models/colonization-outpost-world';
import type { OuterResearchOutpostPlanetId } from '@app/core/models';

interface PlanetStatView {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly level: number;
}

@Component({
  selector: 'app-planet-overview',
  standalone: true,
  imports: [ColonizationEconomyReadComponent, ColonizationCivilizationChecklistComponent,
    PlanetResearchOutpostsComponent],
  providers: [ColonizationLiveEconomyService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './overview.component.html',
  styleUrl: './overview.component.scss',
})
export class PlanetOverviewComponent {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  readonly liveEconomy = inject(ColonizationLiveEconomyService);

  readonly planetId = input.required<string>();
  readonly mode = input.required<'overview' | 'terraforming'>();
  readonly showHabitability = input(true);
  readonly colonizationPreparation = input<ColonizationPanelPreparation | null>(null);
  readonly preparedColonization = computed(() => getCoherentColonizationPreparation(this.colonizationPreparation(), this.planetId()));
  readonly hasColonization = computed(() => this.planetId() === 'mars' || this.planetId() === 'venus');
  readonly outpostPlanetId = computed<OuterResearchOutpostPlanetId | null>(() => {
    const id = this.planetId();
    return isOuterResearchOutpostPlanetId(id) ? id : null;
  });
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
  readonly earthResearchOutcomes = computed(() => {
    if (this.planetId() !== 'earth') return [];
    const completed = this.gameState.completedTechs();
    return this.data.getResearchNodesForPlanet('earth').flatMap(node =>
      node.earthOutcome && completed.includes(node.id) ? [node.earthOutcome] : []);
  });

  constructor() {
    effect(() => {
      const id = this.planetId();
      this.liveEconomy.setPlanet(id === 'mars' || id === 'venus' ? id : null);
    });
  }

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
    const stats = [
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
    ];
    if (['earth', 'venus', 'mars'].includes(this.planetId()) || planet.population > 0) {
      stats.push(this.stat(
        'population', 'Population', population, Math.min(1, planet.population / 8e9),
      ));
    }
    return stats;
  }

  private stat(id: string, label: string, value: string, level: number): PlanetStatView {
    return { id, label, value, level: Math.max(0.02, level) };
  }

}
