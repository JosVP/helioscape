import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal,
  untracked } from '@angular/core';
import type {
  ColonizationActionEvaluation, ColonizationPlanetId, DevelopmentRequest, FoundingRequest,
  InvestmentPreset, InvestmentPresetId, ProjectionSurfaceState, SettlementDevelopmentStage,
} from '@app/core/models';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationService } from '@app/core/systems/colonization.service';
import { ColonizationProjectionService } from '@app/core/systems/colonization-projection.service';
import { getRelevantColonizationRegions } from '@app/core/systems/colonization/colonization-region-availability';
import { getNextDevelopmentStage } from '@app/core/systems/colonization/colonization-economy';
import { ColonizationProjectionSelectorComponent } from './colonization-projection-selector.component';
import { ColonizationOutputComponent } from './colonization-output.component';
import { SettlementHistoryComponent } from './settlement-history.component';
import { SettlementIdentityService } from '@app/core/systems/settlement-identity.service';
import type { ColonizationPanelActionRequest } from './colonization-panel-action.model';
import { formatColonizationPopulation, formatColonizationStage } from './colonization-display';
import { ColonizationDebugPanelComponent } from './colonization-debug-panel.component';
interface InvestmentPresetView {
  readonly preset: InvestmentPreset;
  readonly evaluation: ColonizationActionEvaluation | null;
}
@Component({
  selector: 'app-colonization-panel',
  standalone: true,
  imports: [ColonizationProjectionSelectorComponent, ColonizationOutputComponent,
    SettlementHistoryComponent, ColonizationDebugPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './colonization-panel.component.html',
  styleUrl: './colonization-panel.component.scss',
})
export class ColonizationPanelComponent {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly colonization = inject(ColonizationService);
  private readonly projections = inject(ColonizationProjectionService);
  readonly identity = inject(SettlementIdentityService);
  readonly uiState = inject(ColonizationUiStateService);

  readonly planetId = input.required<ColonizationPlanetId>();
  readonly allocation = signal(0);
  readonly presetId = signal<InvestmentPresetId>('standard');
  readonly actionStatus = signal('Select a region marker to inspect a candidate.');
  readonly settlementName = signal('');

  readonly definition = computed(() => this.data.getColonizationPlanet(this.planetId()));
  readonly gameYear = computed(() => this.gameState.gameYear());
  readonly tuning = computed(() => this.data.getColonizationShared());
  readonly planetState = computed(() => this.gameState.colonization()[this.planetId()]);
  readonly relevantRegions = computed(() =>
    getRelevantColonizationRegions(this.definition(), this.planetState()));
  readonly planetOutput = computed(() => this.colonization.getPlanetOutput(this.planetId()));
  readonly selectedRegion = computed(() => this.definition().regions.find((region) =>
    region.id === this.uiState.selectedRegionId()) ?? null);
  readonly settlement = computed(() => {
    const regionId = this.selectedRegion()?.id;
    return Object.values(this.planetState().settlements)
      .find((item) => item.regionId === regionId) ?? null;
  });
  readonly commitment = computed(() => {
    const settlementId = this.settlement()?.id;
    const regionId = this.selectedRegion()?.id;
    return this.planetState().commitments.find((item) => item.settlementId === settlementId ||
      (item.kind === 'founding' && item.regionId === regionId)) ?? null;
  });
  readonly projectionTimeline = computed(() => this.projections.getTimeline(this.planetId()));
  readonly currentProjection = computed(() => {
    const region = this.selectedRegion();
    return region ? this.projections.lookup(this.planetId(), region.id, null) : null;
  });
  readonly projectedProjection = computed(() => {
    const region = this.selectedRegion();
    const phaseId = this.uiState.selectedProjectionPhaseId();
    return region && phaseId ? this.projections.lookup(this.planetId(), region.id, phaseId) : null;
  });
  readonly adjacentNames = computed(() => {
    const region = this.selectedRegion();
    if (!region) return [];
    return region.neighborRegionIds.map((id) => this.definition().regions.find((item) => item.id === id))
      .filter((item) => item !== undefined).map((item) => item.displayName);
  });
  readonly nextStage = computed(() => {
    const settlement = this.settlement();
    return settlement ? getNextDevelopmentStage(settlement.developmentStage,
      this.tuning().developmentStages) : null;
  });
  readonly projectedPopulation = computed(() =>
    (this.settlement()?.population ?? 0) + this.allocation());
  readonly investmentViews = computed<readonly InvestmentPresetView[]>(() =>
    this.tuning().investmentPresets.map((preset) => ({
      preset, evaluation: this.evaluateAction(preset.id),
    })));
  readonly actionEvaluation = computed(() => this.evaluateAction(this.presetId()));
  readonly settlementOutput = computed(() => {
    const settlement = this.settlement();
    return settlement ? this.colonization.getSettlementOutput(this.planetId(), settlement.id) : null;
  });
  readonly selectedInvestment = computed(() => this.investmentViews()
    .find((view) => view.preset.id === this.presetId()) ?? null);
  readonly minimumAllocation = computed(() => this.settlement()
    ? 0 : this.tuning().minimumFoundingSettlers);
  readonly maximumAllocation = computed(() =>
    Math.max(this.minimumAllocation(), this.planetState().availableSettlers));
  readonly selectionKey = computed(() => {
    const regionId = this.selectedRegion()?.id ?? 'none';
    const settlementId = this.settlement()?.id ?? 'candidate';
    return `${this.planetId()}:${regionId}:${settlementId}`;
  });
  readonly canDecrease = computed(() => this.allocation() > this.minimumAllocation());
  readonly canIncrease = computed(() =>
    this.allocation() + this.tuning().settlerStep <= this.planetState().availableSettlers);
  readonly actionLabel = computed(() => this.settlement()
    ? `Consolidate to ${formatColonizationStage(this.nextStage()?.id ?? null)}` : 'Establish colony');
  readonly nameValidation = computed(() =>
    this.identity.validateName(this.planetId(), this.settlementName()));
  readonly nameSuggestions = computed(() =>
    this.identity.suggestions(this.planetId(), this.selectedRegion()?.id ?? null));
  constructor() {
    effect(() => this.uiState.syncProjectionPath(
      this.projections.getActiveVariant(this.planetId())));
    effect(() => {
      this.selectionKey();
      const settlement = this.settlement();
      const step = this.tuning().settlerStep;
      const minimum = this.tuning().minimumFoundingSettlers;
      const nextStage = this.nextStage();
      const needed = settlement && nextStage
        ? Math.max(0, nextStage.minimumPopulation - settlement.population) : minimum;
      untracked(() => {
        this.allocation.set(Math.min(this.maximumAllocation(), Math.ceil(needed / step) * step));
        this.presetId.set('standard');
        this.settlementName.set(settlement?.name ?? this.identity.suggestedName(
          this.planetId(), this.selectedRegion()?.id ?? null));
        this.actionStatus.set(this.selectedRegion()
          ? 'Allocation preview ready.' : 'Select a region marker to inspect a candidate.');
      });
    });
    effect(() => {
      const minimum = this.minimumAllocation();
      const maximum = this.maximumAllocation();
      const allocation = untracked(() => this.allocation());
      const clamped = Math.min(maximum, Math.max(minimum, allocation));
      if (clamped !== allocation) this.allocation.set(clamped);
    });
  }
  selectPreset(id: InvestmentPresetId): void { this.presetId.set(id); }
  selectProjection(phaseId: string | null): void { this.uiState.selectProjectionPhase(phaseId); }
  decreaseAllocation(): void {
    this.allocation.update((value) => Math.max(this.minimumAllocation(),
      value - this.tuning().settlerStep));
  }
  increaseAllocation(): void {
    this.allocation.update((value) => Math.min(this.planetState().availableSettlers,
      value + this.tuning().settlerStep));
  }
  onAllocationInput(event: Event): void {
    const inputElement = event.target;
    if (inputElement instanceof HTMLInputElement) this.allocation.set(Number(inputElement.value));
  }
  onSettlementNameInput(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.settlementName.set(event.target.value);
  }
  commit(): void {
    const request = this.buildRequest(this.presetId());
    const committed = request?.kind === 'development'
      ? this.colonization.startDevelopment(request.value)
      : request?.kind === 'founding' ? this.colonization.startFounding(request.value) : false;
    this.actionStatus.set(committed
      ? 'Commitment accepted. Settlers reserved and Mercury resources deducted.'
      : this.actionEvaluation()?.reasonLabel ?? 'Commitment could not be accepted.');
  }
  formatPopulation(value: number): string { return formatColonizationPopulation(value); }
  formatStage(value: SettlementDevelopmentStage | null): string {
    return formatColonizationStage(value);
  }
  stars(value: number): string { return `${'★'.repeat(value)}${'☆'.repeat(5 - value)}`; }
  surfaceLabel(value: ProjectionSurfaceState): string {
    return value.replace('_', ' ').replace(/^./, (letter) => letter.toUpperCase());
  }
  private evaluateAction(presetId: InvestmentPresetId): ColonizationActionEvaluation | null {
    const request = this.buildRequest(presetId);
    if (!request) return null;
    return request.kind === 'development'
      ? this.colonization.evaluateDevelopment(request.value)
      : this.colonization.evaluateFounding(request.value);
  }
  private buildRequest(presetId: InvestmentPresetId):
    ColonizationPanelActionRequest | null {
    const region = this.selectedRegion();
    if (!region) return null;
    const settlement = this.settlement();
    const nextStage = this.nextStage();
    if (settlement && nextStage) return { kind: 'development', value: {
      planetId: this.planetId(), settlementId: settlement.id, settlers: this.allocation(),
      investmentPresetId: presetId, targetStage: nextStage.id,
    } };
    if (settlement) return null;
    return { kind: 'founding', value: {
      planetId: this.planetId(), settlementId: `${region.id}_settlement`,
      settlementName: this.settlementName(), settlementType: 'surface', regionId: region.id,
      settlers: this.allocation(), investmentPresetId: presetId,
    } };
  }
}
