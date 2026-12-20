import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import type { InvestmentPresetId } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationService } from '@app/core/systems/colonization.service';
import { VenusCloudSettlementService } from '@app/core/systems/colonization/venus-cloud-settlement.service';
import { SettlementIdentityService } from '@app/core/systems/settlement-identity.service';
import type { ColonizationActionQuote, ColonizationInvestmentView,
  ColonizationPanelActionRequest, PreparedColonizationActionRead } from './colonization-panel-action.model';
import { ColonizationPanelStateService } from './colonization-panel-state.service';
import type { SettlementFocus } from '@app/core/models/colonization-settlement.model';
import { buildPrototypeRequest, evaluatePrototypeRequest } from './colonization-prototype-action';
import { formatColonizationCost, formatColonizationPopulation } from './colonization-display';
import { ColonizationPanelDrafts } from './colonization-panel-drafts';
import type { PreparedAtmosphericSiteDefinition } from '@app/core/models/colonization-prepared-atmospheric-site.model';
import { getColonizationPanelFocusOptions } from './colonization-panel-focus-options';

/** Shared transient draft, quote and commit orchestration. No gameplay mutations here. */
@Injectable()
export class ColonizationPanelActionsService {
  readonly state = inject(ColonizationPanelStateService);
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);
  private readonly colonization = inject(ColonizationService);
  private readonly cloudSettlements = inject(VenusCloudSettlementService);
  private readonly identity = inject(SettlementIdentityService);
  private readonly submittedQuote = signal<ColonizationActionQuote | null>(null);
  private readonly drafts = new ColonizationPanelDrafts();
  private draftTimeline = -1;
  readonly isSubmitted = computed(() => this.submittedQuote() !== null);
  readonly allocation = signal(0);
  readonly presetId = signal<InvestmentPresetId>('standard');
  readonly settlementName = signal('');
  readonly primaryFocus = signal<SettlementFocus | null>(null);
  readonly siteId = signal<string | null>(null);
  readonly cloudSiteOptions = computed<readonly PreparedAtmosphericSiteDefinition[]>(() =>
    this.state.isVenus() && !this.state.settlement()
      ? this.data.getColonizationContractDefinitions().cloudSites : []);
  readonly selectedCloudSite = computed(() => this.cloudSiteOptions()
    .find(site => site.definition.id === this.siteId()) ?? null);
  private readonly confirmationKey = signal<string | null>(null);
  readonly confirmationMessage = signal<string | null>(null);
  readonly focusOptions = computed(() => getColonizationPanelFocusOptions(this.state, this.data,
    this.selectedCloudSite()));
  readonly selectedFocus = computed(() => this.focusOptions().find(focus => focus.id === this.primaryFocus()) ?? null);
  readonly preparedAction = computed<PreparedColonizationActionRead>(() => {
    const founding = this.state.selectedPreparation()?.founding;
    return founding ? { kind: 'read-only', founding, primaryFocus: this.primaryFocus(),
      settlers: this.allocation(), commandStatus: 'blocked',
      reason: 'This read-only panel cannot submit the live root-owned action.' }
      : { kind: 'unavailable', reason: 'No authoritative v6 target, funding quote or launch status supplied.' };
  });
  readonly actionStatus = signal('');
  readonly maximumAllocation = computed(() =>
    Math.max(0, this.gameState.colonization().earthSettlerPool.availableSettlers));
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
    ? !!this.state.nextTier() : this.state.isVenus() || !!this.state.selectedRegion()));

  constructor() {
    effect(() => {
      const key = this.state.contextKey(), revision = this.state.timelineRevision();
      untracked(() => {
        if (revision !== this.draftTimeline) { this.drafts.clear(); this.draftTimeline = revision; }
        this.backFromConfirmation();
        this.drafts.enter(key, { allocation: this.allocation, presetId: this.presetId,
          settlementName: this.settlementName, siteId: this.siteId, primaryFocus: this.primaryFocus,
          submittedQuote: this.submittedQuote, actionStatus: this.actionStatus }, () => this.resetDraft(),
          value => Math.min(this.maximumAllocation(), Math.max(this.minimumAllocation(), value)));
      });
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
    this.drafts.clear();
    this.state.uiState.clearSelection();
    this.resetDraft();
    this.drafts.enter(this.state.contextKey(), { allocation: this.allocation, presetId: this.presetId,
      settlementName: this.settlementName, siteId: this.siteId, primaryFocus: this.primaryFocus,
      submittedQuote: this.submittedQuote, actionStatus: this.actionStatus }, () => {}, value => value);
  }
  selectPreset(id: InvestmentPresetId): void { this.presetId.set(id); }
  selectFocus(id: SettlementFocus): void {
    if (!this.isSubmitted() && this.focusOptions().some(focus => focus.id === id)) this.primaryFocus.set(id);
  }
  selectSite(id: string): void {
    if (this.isSubmitted() || !this.cloudSiteOptions().some(site => site.definition.id === id)) return;
    this.siteId.set(id);
    if (!this.focusOptions().some(focus => focus.id === this.primaryFocus())) this.primaryFocus.set(null);
  }
  requestConfirmation(): void {
    if (this.state.settlement() || this.state.isVenus()) { this.commit(); return; }
    if (this.isSubmitted() || !this.quote()?.isValid) return;
    this.confirmationKey.set(this.currentConfirmationKey());
    this.confirmationMessage.set(`We reserve ${formatColonizationPopulation(this.safeAllocation())} settlers for ${
      this.settlementName()} and their first-year support. Settlers remain on Earth until a funded flight launches. Back keeps our draft.`);
  }
  backFromConfirmation(): void {
    this.confirmationKey.set(null);
    this.confirmationMessage.set(null);
  }
  confirmFounding(): void {
    const key = this.confirmationKey();
    this.backFromConfirmation();
    if (!key || key !== this.currentConfirmationKey()) {
      this.actionStatus.set('We review this form again: target, allocation or quote changed. Nothing was committed.');
      return;
    }
    this.commit();
  }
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
    // A consumed draft cannot dispatch again; New explicitly clears its host-lifetime record.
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
    if (committed) this.submittedQuote.set({ ...quote,
      isValid: false, reasonLabel: 'We can choose New settlement to plan another settlement.' });
    this.actionStatus.set(committed ? request.kind === 'cloud-founding'
      ? `We pay ${formatColonizationCost(quote.componentCost ?? quote.mercuryCost)} for components, reserve ${
        formatColonizationCost(quote.passengerSupportCost ?? quote.mercuryCost)} for passenger support, and commit ${
        formatColonizationCost(quote.mercuryCost)} in total.`
      : 'We reserve settlers and commit Mercury resources.'
      : quote.reasonLabel ?? 'We cannot accept this commitment.');
  }

  private safeAllocation(): number {
    return Math.max(0, Math.min(this.maximumAllocation(), this.allocation()));
  }
  private resetDraft(): void {
    this.backFromConfirmation();
    this.primaryFocus.set(null);
    this.siteId.set(null);
    this.submittedQuote.set(null);
    const city = this.state.settlement(), next = this.state.nextTier();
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
    return buildPrototypeRequest(this.state, this.settlementName(), this.safeAllocation(),
      presetId, this.primaryFocus(), this.siteId());
  }
  private evaluate(presetId: InvestmentPresetId): ColonizationActionQuote | null {
    const submitted = this.submittedQuote();
    if (submitted) return submitted;
    return evaluatePrototypeRequest(this.buildRequest(presetId), this.state, this.colonization,
      this.cloudSettlements, this.projectedPopulation());
  }
  private currentConfirmationKey(): string {
    return JSON.stringify([this.state.timelineRevision(), this.state.contextKey(),
      this.buildRequest(this.presetId()), this.quote(), this.primaryFocus()]);
  }
}