import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import type { TerraformingPhase, TerraformingPlanetId } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import { ProgressBarComponent } from '@app/shared/components/progress-bar/progress-bar.component';

type PhaseStatus = 'completed' | 'current' | 'future';

interface EuropaTransitStatus {
  progress: number;
  remainingYears: number;
  moonName: string;
}

@Component({
  selector: 'app-terraforming-phase-tracker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ProgressBarComponent],
  templateUrl: './terraforming-phase-tracker.component.html',
  styleUrl: './terraforming-phase-tracker.component.scss',
})
export class TerraformingPhaseTrackerComponent {
  private readonly gameState = inject(GameStateService);
  private readonly terraformingService = inject(TerraformingService);
  private readonly data = inject(DataService);

  readonly planetId = input.required<string>();
  readonly showProgressBar = input(true);

  readonly allPhases = computed((): TerraformingPhase[] => {
    const tf = this.gameState.terraforming()[this.planetId()];
    if (!tf) return [];

    let planetData;
    try {
      planetData = this.data.getTerraformingPlanet(this.planetId() as TerraformingPlanetId);
    } catch {
      return [];
    }

    const decision = tf.venusOpeningDecision;
    const all: TerraformingPhase[] = [
      ...(planetData.openingDecision ? [planetData.openingDecision] : []),
      ...planetData.phases,
    ];

    // For Venus: filter phases by path variant once the decision is committed.
    return all.filter((phase) => {
      if (!phase.pathVariant) return true;
      if (this.planetId() !== 'venus') return true;
      if (!decision) {
        // Before decision: show only phases with no pathVariant (or default)
        return phase.pathVariant === 'default';
      }
      const committed = decision === 'wild' ? 'wild_venus' : 'europa_impact';
      return phase.pathVariant === committed;
    });
  });

  readonly currentPhaseId = computed(
    () => this.gameState.terraforming()[this.planetId()]?.currentPhaseId ?? null,
  );

  readonly progress = computed(() =>
    this.terraformingService.getPhaseProgress(this.planetId(), this.gameState.gameYear()),
  );

  readonly phaseActive = computed(() =>
    this.terraformingService.isCurrentPhaseActive(this.planetId()),
  );

  readonly europaTransit = computed((): EuropaTransitStatus | null => {
    if (this.planetId() !== 'venus') return null;

    const tf = this.gameState.terraforming()['venus'];
    const europa = this.gameState.europaState();
    if (!tf || tf.venusOpeningDecision !== 'europa_impact') return null;
    if (!europa.missionAuthorised || europa.impacted) return null;

    const mission = this.gameState.europaImpactMission();
    if (mission.status !== 'in_transit' || mission.departureYear === null) return null;
    const startYear = mission.departureYear;
    const currentYear = this.gameState.gameYear();
    const duration = Math.max(1, europa.impactYear - startYear);
    const progress = Math.min(1, Math.max(0, (currentYear - startYear) / duration));

    return {
      progress,
      remainingYears: Math.max(0, europa.impactYear - currentYear),
      moonName: this.data.getMoonData(mission.moonId)?.displayName ?? mission.moonId,
    };
  });

  /** Returns the display status for a given phase id. */
  phaseStatus(phaseId: string): PhaseStatus {
    const tf = this.gameState.terraforming()[this.planetId()];
    if (!tf) return 'future';
    if (tf.completedPhaseIds.includes(phaseId)) return 'completed';
    if (tf.currentPhaseId === phaseId) return 'current';
    return 'future';
  }
}
