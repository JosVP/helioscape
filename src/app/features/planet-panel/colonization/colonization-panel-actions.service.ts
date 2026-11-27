import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import type { InvestmentPresetId } from '@app/core/models';
import { ColonizationService } from '@app/core/systems/colonization.service';
import { VenusCloudSettlementService } from '@app/core/systems/colonization/venus-cloud-settlement.service';
import { SettlementIdentityService } from '@app/core/systems/settlement-identity.service';
import type { ColonizationActionQuote, ColonizationInvestmentView,
  ColonizationPanelActionRequest } from './colonization-panel-action.model';
import { ColonizationPanelStateService } from './colonization-panel-state.service';

/** Shared transient draft, quote and commit orchestration. No gameplay mutations here. */
@Injectable()
export class ColonizationPanelActionsService {
  readonly state = inject(ColonizationPanelStateService);
  private readonly colonization = inject(ColonizationService);
  private readonly cloudSettlements = inject(VenusCloudSettlementService);
  private readonly identity = inject(SettlementIdentityService);
  private readonly submittedQuote = signal<ColonizationActionQuote | null>(null);
  readonly isSubmitted = computed(() => this.submittedQuote() !== null);
  readonly allocation = signal(0);
  readonly presetId = signal<InvestmentPresetId>('standard');
  readonly settlementName = signal('');
  readonly actionStatus = signal('');
  readonly maximumAllocation = computed(() => Math.max(0, this.state.planetState().availableSettlers));
  readonly minimumAllocation = computed(() => this.state.settlement() ? 0
    : Math.min(this.state.tuning().minimumFoundingSettlers, this.maximumAllocation()));
  readonly rangeStep = computed(() => {
    const step = this.state.tuning().settlerStep, minimum = this.minimumAllocation();
    // A clamped remainder must be representable by the native range, not silently snapped away.
    return (this.maximumAllocation() - minimum) % step === 0 &&
      (this.allocation() - minimum) % step === 0 ? step : 1;
  });
  readonly canDecrease = computed(() => this.allocation() > this.minimumAllocation());
  readonly canIncrease = computed(() => this.allocation() < this.maximumAllocation());
  readonly projectedPopulation = computed(() => (this.state.settlement()?.population ?? 0) + this.safeAllocation());
  readonly nameValidation = computed(() => this.state.isVenus()
    ? this.cloudSettlements.validateName(this.settlementName())
    : this.identity.validateName(this.state.planetId(), this.settlementName()));
  readonly quote = computed(() => this.evaluate(this.presetId()));
  readonly actionEvaluation = computed(() => this.quote()?.regionalEvaluation ?? null);
  readonly investmentViews = computed<readonly ColonizationInvestmentView[]>(() =>
    this.state.tuning().investmentPresets.map((preset) => ({ preset, quote: this.evaluate(preset.id) })));
  readonly actionLabel = computed(() => this.state.settlement() ? 'Queue settlement investment'
    : this.state.isVenus() ? 'Queue cloud settlement' : 'Establish colony');
  readonly canShowForm = computed(() => !this.state.commitment() && (this.state.settlement()
    ? !!this.state.nextStage() : this.state.isVenus() || !!this.state.selectedRegion()));

  constructor() {
    effect(() => {
      this.state.contextKey();
      untracked(() => this.resetDraft());
    });
    effect(() => {
      const maximum = this.maximumAllocation(), minimum = this.minimumAllocation();
      untracked(() => {
        const allocation = Math.min(maximum, Math.max(minimum, this.allocation()));
        if (this.allocation() !== allocation) this.allocation.set(allocation);
      });
    });
  }

  beginFounding(): void {
    this.state.uiState.clearSelection();
    this.resetDraft();
  }
  selectPreset(id: InvestmentPresetId): void { this.presetId.set(id); }
  setAllocation(value: number): void {
    this.allocation.set(Number.isFinite(value) ? Math.min(this.maximumAllocation(),
      Math.max(this.minimumAllocation(), Math.floor(value))) : this.minimumAllocation());
  }
  decreaseAllocation(): void { this.setAllocation(this.allocation() - this.state.tuning().settlerStep); }
  increaseAllocation(): void { this.setAllocation(this.allocation() + this.state.tuning().settlerStep); }
  onAllocationInput(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.setAllocation(Number(event.target.value));
  }
  onSettlementNameInput(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.settlementName.set(event.target.value);
  }
  commit(): void {
    // A consumed cloud draft only reopens through New settlement, never edits or live simulation updates.
    if (this.isSubmitted()) return;
    // Rebuild and revalidate against live availability; a stale range can never overcommit.
    this.setAllocation(this.safeAllocation());
    const request = this.buildRequest(this.presetId());
    const quote = this.evaluate(this.presetId());
    if (!request || !quote?.isValid || this.state.commitment()) {
      this.actionStatus.set(quote?.reasonLabel ?? 'We cannot accept this commitment.');
      return;
    }
    const committed = request.kind === 'cloud-founding' ? this.cloudSettlements.start(request.value)
      : request.kind === 'development' ? this.colonization.startDevelopment(request.value)
        : this.colonization.startFounding(request.value);
    if (committed && request.kind === 'cloud-founding') this.submittedQuote.set({ ...quote,
      isValid: false, reasonLabel: 'We can choose New settlement to plan another settlement.' });
    this.actionStatus.set(committed ? request.kind === 'cloud-founding'
      ? 'We queue three cloud-settlement components through Mercury.'
      : 'We reserve settlers and commit Mercury resources.'
      : quote.reasonLabel ?? 'We cannot accept this commitment.');
  }

  private safeAllocation(): number {
    return Math.max(0, Math.min(this.maximumAllocation(), this.allocation()));
  }
  private resetDraft(): void {
    this.submittedQuote.set(null);
    const city = this.state.settlement(), next = this.state.nextStage();
    const needed = city && next ? Math.max(0, next.minimumPopulation - city.population)
      : this.state.tuning().minimumFoundingSettlers;
    const step = this.state.tuning().settlerStep;
    this.allocation.set(Math.min(this.maximumAllocation(), Math.ceil(needed / step) * step));
    this.presetId.set('standard');
    this.settlementName.set(city?.name ?? this.identity.suggestedName(this.state.planetId(),
      this.state.isVenus() ? null : this.state.selectedRegion()?.id ?? null));
    this.actionStatus.set('We can inspect allocation and investment before committing.');
  }
  private buildRequest(presetId: InvestmentPresetId): ColonizationPanelActionRequest | null {
    const city = this.state.settlement(), next = this.state.nextStage();
    if (city) return next ? { kind: 'development', value: {
      planetId: this.state.planetId(), settlementId: city.id, settlers: this.safeAllocation(),
      investmentPresetId: presetId, targetStage: next.id,
    } } : null;
    if (this.state.isVenus()) return { kind: 'cloud-founding', value: {
      name: this.settlementName(), settlers: this.safeAllocation(), investmentPresetId: presetId,
    } };
    const region = this.state.selectedRegion();
    return region ? { kind: 'founding', value: {
      planetId: this.state.planetId(), settlementId: `${region.id}_settlement`,
      settlementName: this.settlementName(), settlementType: 'surface', regionId: region.id,
      settlers: this.safeAllocation(), investmentPresetId: presetId,
    } } : null;
  }
  private evaluate(presetId: InvestmentPresetId): ColonizationActionQuote | null {
    const submitted = this.submittedQuote();
    if (submitted) return submitted;
    const request = this.buildRequest(presetId);
    if (!request) return null;
    if (request.kind === 'cloud-founding') {
      const evaluation = this.cloudSettlements.evaluateStart(request.value);
      return { isValid: evaluation.isValid, reasonLabel: evaluation.reason,
        mercuryCost: evaluation.totalCost, completionYear: evaluation.estimatedCompletionYear,
        durationYears: evaluation.estimatedCompletionYear === null ? null
          : evaluation.estimatedCompletionYear - this.state.gameYear(),
        resultPopulation: request.value.settlers, resultStage: 'pioneer', regionalEvaluation: null };
    }
    const evaluation = request.kind === 'development'
      ? this.colonization.evaluateDevelopment(request.value) : this.colonization.evaluateFounding(request.value);
    return { isValid: evaluation.isValid, reasonLabel: evaluation.reasonLabel,
      mercuryCost: evaluation.mercuryCost, durationYears: evaluation.durationYears,
      completionYear: this.state.gameYear() + evaluation.durationYears,
      resultPopulation: this.projectedPopulation(), resultStage: request.kind === 'development'
        ? request.value.targetStage : 'pioneer', regionalEvaluation: evaluation };
  }
}