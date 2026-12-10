import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import type { ColonizationPlanetId, InvestmentPresetId } from '@app/core/models';
import { SettingsService } from '@app/core/services/settings.service';
import { ColonizationPanelStateService } from './colonization-panel-state.service';
import { ColonizationPanelActionsService } from './colonization-panel-actions.service';
import { ColonizationActionFormComponent } from './colonization-action-form.component';
import { ColonizationSettlementDetailComponent } from './colonization-settlement-detail.component';
import { ColonizationOutputComponent } from './colonization-output.component';
import { SettlementHistoryComponent } from './settlement-history.component';
import { ColonizationDebugPanelComponent } from './colonization-debug-panel.component';
import { EarthLaunchStatusComponent } from './earth-launch-status.component';
import { formatColonizationPopulation, formatColonizationStage } from './colonization-display';
import type { ColonizationPanelPreparation } from './colonization-preparation.model';
import { ColonizationPreparedPanelComponent } from './colonization-prepared-panel.component';
import { formatColonizationPercent } from './colonization-preparation-display';

@Component({
  selector: 'app-colonization-panel',
  standalone: true,
  imports: [ColonizationActionFormComponent, ColonizationSettlementDetailComponent,
    ColonizationOutputComponent, ColonizationPreparedPanelComponent,
    SettlementHistoryComponent, ColonizationDebugPanelComponent, EarthLaunchStatusComponent],
  providers: [ColonizationPanelStateService, ColonizationPanelActionsService],
  host: { '[style.--colonization-text-scale]': 'settings.textSizeMultiplier()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './colonization-panel.component.html',
  styleUrl: './colonization-panel.component.scss',
})
export class ColonizationPanelComponent {
  protected readonly settings = inject(SettingsService);
  readonly planetId = input.required<ColonizationPlanetId>();
  readonly preparation = input<ColonizationPanelPreparation | null>(null);
  readonly state = inject(ColonizationPanelStateService);
  readonly actions = inject(ColonizationPanelActionsService);
  // Public draft aliases retained for existing Mars interaction callers.
  readonly uiState = this.state.uiState;
  readonly allocation = this.actions.allocation;
  readonly presetId = this.actions.presetId;
  readonly settlementName = this.actions.settlementName;
  readonly actionEvaluation = this.actions.actionEvaluation;
  readonly formatPopulation = formatColonizationPopulation;
  readonly formatStage = formatColonizationStage;
  readonly formatPercent = formatColonizationPercent;
  private readonly foundingRequested = signal(false);
  readonly pendingCount = computed(() => this.state.pendingFoundings().length +
    this.state.pendingDevelopments().length + this.state.cloudProjects().length);
  readonly firstRegionAvailable = computed(() => this.state.planetState().isUnlocked
    && this.state.settlements().length === 0 && this.pendingCount() === 0);
  readonly rosterOpen = signal(false);
  private readonly rosterSelectionKey = computed(() => `${this.planetId()}:${
    this.state.settlement()?.id ?? this.state.selectedRegion()?.id ?? 'none'}`);

  constructor() {
    effect(() => this.state.setPreparation(this.preparation()));
    effect(() => {
      this.state.setPlanet(this.planetId());
      this.foundingRequested.set(false);
    });
    effect(() => {
      this.rosterSelectionKey();
      untracked(() => this.rosterOpen.set(!this.state.settlement() && !this.state.selectedRegion() &&
        !this.foundingRequested() && this.state.settlements().length + this.pendingCount() > 0));
    });
  }
  beginFounding(): void {
    this.foundingRequested.set(true);
    this.rosterOpen.set(false);
    this.actions.beginFounding();
  }
  onRosterToggle(event: Event): void {
    if (event.target instanceof HTMLDetailsElement) this.rosterOpen.set(event.target.open);
  }
  selectSettlement(id: string): void {
    this.foundingRequested.set(false);
    this.rosterOpen.set(false);
    this.state.selectSettlement(id);
  }
  selectPreset(id: InvestmentPresetId): void { this.actions.selectPreset(id); }
  selectPreparedRegion(id: string): void {
    // Never turn unknown sample geography into a live target or choose a focus implicitly.
    if (this.state.definition().regions.some(region => region.id === id)) {
      this.uiState.selectRegion(this.planetId(), id);
    }
  }
  selectProjection(id: string | null): void { this.state.selectProjection(id); }
  commit(): void { this.actions.commit(); }
}
