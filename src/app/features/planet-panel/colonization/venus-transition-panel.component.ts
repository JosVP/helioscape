import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import type { ResourceStore, SettlementState, VenusTransitionPath } from '@app/core/models';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationProjectionService } from '@app/core/systems/colonization-projection.service';
import { VenusSettlementTransitionService } from '@app/core/systems/colonization/venus-settlement-transition.service';
import { getMarineEnvironmentState } from '@app/core/systems/colonization/venus-transition-visuals';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog.component';
import { formatColonizationCost } from './colonization-display';

@Component({
  selector: 'app-venus-transition-panel',
  standalone: true,
  imports: [ConfirmDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './venus-transition-panel.component.html',
  styleUrl: './venus-transition-panel.component.scss',
})
export class VenusTransitionPanelComponent {
  readonly city = input.required<SettlementState>();
  readonly transitions = inject(VenusSettlementTransitionService);
  readonly projections = inject(ColonizationProjectionService);
  readonly uiState = inject(ColonizationUiStateService);
  readonly data = inject(DataService);
  readonly gameState = inject(GameStateService);
  readonly selectedPath = signal<VenusTransitionPath>('terrestrial');
  readonly confirmationOpen = signal(false);
  readonly status = signal('Inspect a future before making an irreversible commitment.');

  readonly regions = computed(() => this.data.getColonizationPlanet('venus').regions);
  readonly selectedRegionId = computed(() => this.city().plannedRegionId ??
    this.uiState.selectedRegionId());
  readonly destinationRequired = computed(() =>
    this.selectedPath() === 'terrestrial' || this.selectedPath() === 'marine');
  readonly evaluation = computed(() => this.transitions.evaluate(this.city().id,
    this.selectedPath(), this.destinationRequired() ? this.selectedRegionId() : null));
  readonly timeline = computed(() => this.projections.getTimeline('venus'));
  readonly projection = computed(() => {
    const id = this.selectedRegionId();
    return id ? this.projections.lookup('venus', id,
      this.uiState.selectedProjectionPhaseId()) : null;
  });
  readonly marineEnvironment = computed(() => this.city().type === 'marine'
    ? getMarineEnvironmentState(this.city(), this.gameState.gameYear(),
      this.gameState.planets()['venus']?.waterCoveragePercent ?? 0) : null);

  selectPath(path: VenusTransitionPath): void {
    this.selectedPath.set(path);
    this.confirmationOpen.set(false);
  }

  selectRegion(regionId: string): void { this.uiState.selectPlannedRegion('venus', regionId); }
  selectProjection(phaseId: string | null): void { this.uiState.selectProjectionPhase(phaseId); }

  plan(): void {
    const planned = this.transitions.plan(this.city().id, this.selectedPath(),
      this.destinationRequired() ? this.selectedRegionId() : null);
    this.status.set(planned ? 'Projection and destination plan saved.'
      : 'This future cannot be planned at the selected destination.');
  }

  requestConfirmation(): void { this.confirmationOpen.set(true); }
  cancelConfirmation(): void { this.confirmationOpen.set(false); }

  confirm(): void {
    const committed = this.transitions.confirm(this.city().id);
    this.confirmationOpen.set(false);
    this.status.set(committed ? 'Irreversible transition committed.'
      : 'Requirements changed; transition was not committed.');
  }

  formatCost(cost: Readonly<ResourceStore>): string { return formatColonizationCost(cost); }
}
