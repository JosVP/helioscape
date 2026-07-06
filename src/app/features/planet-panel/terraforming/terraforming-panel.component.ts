import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import type { SliderParam, TerraformingPhase, TerraformingPlanetId } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import { TerraformingBoostPanelComponent } from './terraforming-boost-panel/terraforming-boost-panel.component';
import { TerraformingChoicePanelComponent } from './terraforming-choice-panel/terraforming-choice-panel.component';
import { TerraformingPhaseTrackerComponent } from './terraforming-phase-tracker/terraforming-phase-tracker.component';
import { TerraformingSliderComponent } from './terraforming-slider/terraforming-slider.component';

@Component({
  selector: 'app-terraforming-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TerraformingPhaseTrackerComponent,
    TerraformingChoicePanelComponent,
    TerraformingBoostPanelComponent,
    TerraformingSliderComponent,
  ],
  templateUrl: './terraforming-panel.component.html',
  styleUrl: './terraforming-panel.component.scss',
})
export class TerraformingPanelComponent {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  // NOTE: TerraformingService injected to ensure it's eagerly initialised.
  // The panel itself delegates all mutation calls to child components.
  readonly _tf = inject(TerraformingService);

  readonly planetId = input.required<string>();

  readonly terraformingState = computed(() =>
    this.gameState.terraforming()[this.planetId()] ?? null,
  );

  readonly allCrossPlanetFlags = computed(
    () =>
      new Set(
        Object.values(this.gameState.terraforming()).flatMap((tf) => tf.crossPlanetFlagsSet),
      ),
  );

  readonly isVenus = computed(() => this.planetId() === 'venus');

  readonly waitingForVenusDecision = computed(
    () =>
      this.isVenus() &&
      this.terraformingState()?.currentPhaseId === 'venus_opening_decision' &&
      this.terraformingState()?.venusOpeningDecision === null,
  );

  readonly waitingForEuropaImpact = computed(
    () =>
      this.isVenus() &&
      this.terraformingState()?.venusOpeningDecision === 'europa_impact' &&
      !this.gameState.europaState().impacted,
  );

  readonly currentPhase = computed((): TerraformingPhase | null => {
    const tf = this.terraformingState();
    if (!tf) return null;

    try {
      const planetData = this.data.getTerraformingPlanet(this.planetId() as TerraformingPlanetId);
      return planetData.phases.find((phase) => phase.id === tf.currentPhaseId) ?? null;
    } catch {
      return null;
    }
  });

  readonly hasPendingPhaseEvent = computed(
    () => this.terraformingState()?.pendingPhaseEvent !== null,
  );

  readonly showProgressBar = computed(() => {
    const tf = this.terraformingState();
    const paused = this.gameState.isPaused();
    if (!tf) return false;
    if (paused && tf.pendingPhaseEvent !== null) return false;
    return true;
  });

  readonly phaseIsRunning = computed(() => {
    const tf = this.terraformingState();
    const phase = this.currentPhase();
    if (!tf || !phase) return false;
    if (!(phase.requiresChoice ?? false)) return true;
    return phase.choices.some((choice) => tf.activeChoiceIds.includes(choice.id));
  });

  readonly awaitingPhaseChoice = computed(() => {
    const tf = this.terraformingState();
    const phase = this.currentPhase();
    if (!tf || !phase) return false;
    if (!(phase.requiresChoice ?? false) || phase.choices.length === 0) return false;
    return !phase.choices.some((choice) => tf.activeChoiceIds.includes(choice.id));
  });

  readonly showChoicePanel = computed(
    () => this.awaitingPhaseChoice() && !this.hasPendingPhaseEvent(),
  );

  readonly showRunningControls = computed(
    () => this.phaseIsRunning() && !this.hasPendingPhaseEvent(),
  );

  /** Sliders from static data; empty array if planet has none or data not loaded. */
  readonly sliders = computed((): SliderParam[] => {
    const tf = this.terraformingState();
    if (!tf) return [];

    try {
      const activeAlwaysAvailableIds = new Set(tf.activeAlwaysAvailableIds);
      const currentPhaseId = tf.currentPhaseId;
      const allCrossPlanetFlags = this.allCrossPlanetFlags();

      return this.data
        .getTerraformingPlanet(this.planetId() as TerraformingPlanetId)
        .sliders.filter((slider) => {
          if (slider.id === 'venus_slider_dyson_shade') {
            return (
              currentPhaseId === slider.affectsPhaseId ||
              activeAlwaysAvailableIds.has('venus_aa_dyson_shade_adjust')
            );
          }

          if (slider.id === 'venus_slider_extraction_rate') {
            return (
              currentPhaseId === slider.affectsPhaseId &&
              allCrossPlanetFlags.has('moon_captured_mars_orbit')
            );
          }

          return currentPhaseId === slider.affectsPhaseId;
        });
    } catch {
      return [];
    }
  });
}
