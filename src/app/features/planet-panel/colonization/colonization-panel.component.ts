import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import type { ColonizationPlanetId, InvestmentPresetId } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { transportClaims } from '@app/core/systems/colonization/settler-transport-target';
import { SettingsService } from '@app/core/services/settings.service';
import { ColonizationPanelStateService } from './colonization-panel-state.service';
import { ColonizationPanelActionsService } from './colonization-panel-actions.service';
import { ColonizationSecondaryFocusControlsService } from './colonization-secondary-focus-controls.service';
import { SettlerTransportComponent } from './settler-transport.component';
import { ColonizationSettlementDetailComponent } from './colonization-settlement-detail.component';
import { ColonizationOutputComponent } from './colonization-output.component';
import { SettlementHistoryComponent } from './settlement-history.component';
import { ColonizationDebugPanelComponent } from './colonization-debug-panel.component';
import { EarthLaunchStatusComponent } from './earth-launch-status.component';
import { formatColonizationCost, formatColonizationPopulation, formatColonizationStage,
  formatColonizationTonnes } from './colonization-display';
import type { ColonizationPanelPreparation } from './colonization-preparation.model';
import { ColonizationPreparedPanelComponent } from './colonization-prepared-panel.component';
import { ColonizationEconomyReadComponent } from './colonization-economy-read.component';
import { ColonizationCivilizationChecklistComponent } from './colonization-civilization-checklist.component';
import { ColonizationLiveEconomyService } from './colonization-live-economy.service';
import { TerminatorProjectSummaryComponent } from './terminator-project-summary.component';
import { ColonizationPanelRegionScaleService } from './colonization-panel-region-scale.service';
import { VenusCloudFoundingComponent } from './venus-cloud-founding.component';

@Component({
  selector: 'app-colonization-panel',
  standalone: true,
  imports: [SettlerTransportComponent, ColonizationSettlementDetailComponent,
    ColonizationOutputComponent, ColonizationPreparedPanelComponent,
    SettlementHistoryComponent, ColonizationDebugPanelComponent, EarthLaunchStatusComponent,
    ColonizationEconomyReadComponent, ColonizationCivilizationChecklistComponent,
    TerminatorProjectSummaryComponent, VenusCloudFoundingComponent],
  providers: [ColonizationPanelStateService, ColonizationPanelActionsService,
    ColonizationSecondaryFocusControlsService, ColonizationLiveEconomyService,
    ColonizationPanelRegionScaleService],
  host: { '[style.--colonization-text-scale]': 'settings.textSizeMultiplier()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './colonization-panel.component.html',
  styleUrl: './colonization-panel.component.scss',
})
export class ColonizationPanelComponent {
  protected readonly settings = inject(SettingsService);
  private readonly data = inject(DataService);
  private readonly game = inject(GameStateService);
  readonly planetId = input.required<ColonizationPlanetId>();
  readonly preparation = input<ColonizationPanelPreparation | null>(null);
  readonly state = inject(ColonizationPanelStateService);
  readonly liveEconomy = inject(ColonizationLiveEconomyService);
  readonly actions = inject(ColonizationPanelActionsService);
  // Public draft aliases retained for existing Mars interaction callers.
  readonly uiState = this.state.uiState;
  readonly allocation = this.actions.allocation;
  readonly presetId = this.actions.presetId;
  readonly settlementName = this.actions.settlementName;
  readonly formatPopulation = formatColonizationPopulation;
  readonly formatCost = formatColonizationCost;
  readonly formatStage = formatColonizationStage;
  readonly formatAnnualTonnes = formatColonizationTonnes;
  private readonly foundingRequested = signal(false);
  readonly pendingAllocations = computed(() => this.game.colonization().earthSettlerPool.allocations
    .filter(item => item.target.kind === 'ordinary_founding' && item.target.planetId === this.planetId()));
  readonly pendingFlights = computed(() => this.game.colonization()[this.planetId()].earthSettlerTransits
    .filter(item => item.target.kind === 'ordinary_founding'));
  readonly pendingCount = computed(() => this.state.pendingFoundings().length + this.state.cloudProjects().length
    + this.pendingAllocations().length + this.pendingFlights().length);
  readonly geographyNotice = computed(() =>
    this.data.getColonizationPocGeography(this.planetId()).notice);
  readonly firstRegionAvailable = computed(() => this.state.planetState().isUnlocked
    && this.state.settlements().length === 0 && this.pendingCount() === 0
    && transportClaims(this.game.colonization(), this.planetId()).length === 0);
  protected readonly firstRegionContext = computed<'surface' | 'cloud'>(() =>
    this.state.isVenus() && !this.state.planetState().unlockedSettlementTypes
      .some(type => type === 'surface' || type === 'marine') ? 'cloud' : 'surface');
  readonly suggestions = computed(() => {
    if (!this.firstRegionAvailable() || this.uiState.dismissedSuggestions().includes(this.planetId()) ||
        !this.state.planetState().unlockedSettlementTypes.some(type => type === 'surface' || type === 'marine')) return [];
    return [...this.data.getColonizationPocGeography(this.planetId()).recommendations ?? []]
      .sort((a, b) => a.order - b.order).map(item => ({
        ...item, name: this.state.definition().regions.find(region => region.id === item.regionId)?.displayName
          ?? item.regionId,
      }));
  });
  readonly rosterOpen = signal(false);
  private readonly rosterSelectionKey = computed(() => `${this.planetId()}:${
    this.state.settlement()?.id ?? this.state.selectedRegion()?.id ?? 'none'}`);

  constructor() {
    effect(() => this.state.setPreparation(this.preparation()));
    effect(() => {
      this.state.setPlanet(this.planetId());
      this.liveEconomy.setPlanet(this.planetId());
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
      this.uiState.selectSuggestion(this.planetId(), id);
    }
  }
  selectProjection(id: string | null): void { this.state.selectProjection(id); }
  commit(): void { this.actions.commit(); }
}
