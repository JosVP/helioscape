import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import type { SliderParam, TerraformingPlanetId } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import { TerraformingBoostPanelComponent } from './terraforming-boost-panel/terraforming-boost-panel.component';
import { TerraformingChoicePanelComponent } from './terraforming-choice-panel/terraforming-choice-panel.component';
import { TerraformingConditionsComponent } from './terraforming-conditions/terraforming-conditions.component';
import { TerraformingPhaseTrackerComponent } from './terraforming-phase-tracker/terraforming-phase-tracker.component';
import { TerraformingSliderComponent } from './terraforming-slider/terraforming-slider.component';
import { VenusOpeningDecisionComponent } from './venus-opening-decision/venus-opening-decision.component';

@Component({
  selector: 'app-terraforming-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TerraformingPhaseTrackerComponent,
    TerraformingChoicePanelComponent,
    TerraformingBoostPanelComponent,
    TerraformingSliderComponent,
    TerraformingConditionsComponent,
    VenusOpeningDecisionComponent,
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

  readonly isVenus = computed(() => this.planetId() === 'venus');

  readonly openingDecisionPending = computed(
    () => this.isVenus() && this.terraformingState()?.venusOpeningDecision === null,
  );

  /** Sliders from static data; empty array if planet has none or data not loaded. */
  readonly sliders = computed((): SliderParam[] => {
    try {
      return this.data.getTerraformingPlanet(this.planetId() as TerraformingPlanetId).sliders;
    } catch {
      return [];
    }
  });
}
