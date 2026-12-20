import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import type { FundedSettlerAllocation } from '@app/core/models/colonization-settler-pool.model';
import type { PreparedSettlerTarget } from '@app/core/models/colonization-settler.model';
import { isSettlementFocusPermitted } from '@app/core/models/colonization-focus.validation';
import type { OrdinarySettlementEnvironment } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationService } from '@app/core/systems/colonization.service';
import { SettlerTransportService } from '@app/core/systems/settler-transport.service';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog.component';
import { ColonizationPanelStateService } from './colonization-panel-state.service';
import { SettlerFoundingConfirmationService } from './settler-founding-confirmation.service';
import { SettlerTransportDrafts } from './settler-transport-drafts';
import {
  buildSettlerTransportTarget, getSettlerTransportFoundingEnvironment, getSettlerTransportLandingEnvironments,
  getSettlerTransportTargetName, isCloudProjectReady, isSupportedSettlerTarget,
} from './settler-transport-read';
import { formatColonizationCost, formatColonizationPopulation } from './colonization-display';
@Component({
  selector: 'app-settler-transport',
  standalone: true,
  imports: [ConfirmDialogComponent],
  providers: [SettlerFoundingConfirmationService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settler-transport.component.html',
  styleUrl: './settler-transport.component.scss',
})
export class SettlerTransportComponent {
  readonly state = inject(ColonizationPanelStateService);
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly colonization = inject(ColonizationService);
  private readonly transport = inject(SettlerTransportService);
  readonly confirmation = inject(SettlerFoundingConfirmationService);
  readonly pool = computed(() => this.gameState.colonization().earthSettlerPool);
  readonly reserved = computed(() => this.pool().allocations.reduce((sum, item) => sum + item.settlers, 0));
  readonly allocations = computed(() => this.pool().allocations.filter(item =>
    item.target.planetId === this.state.planetId()));
  readonly flights = computed(() => this.state.planetState().earthSettlerTransits);
  readonly fusionReady = computed(() => this.data.getTransportUnlockNodeIds('fusion')
    .some(id => this.gameState.completedTechs().includes(id)));
  private readonly drafts = new SettlerTransportDrafts();
  readonly settlers = this.drafts.settlers;
  readonly name = this.drafts.name;
  readonly focus = this.drafts.focus;
  readonly preset = this.drafts.preset;
  readonly selectedEnvironment = signal<OrdinarySettlementEnvironment | null>(null);
  readonly landingEnvironments = computed<readonly OrdinarySettlementEnvironment[]>(() => {
    return getSettlerTransportLandingEnvironments(this.state.planetId(),
      this.state.selectedRegion()?.id ?? null,
      this.state.planetState().unlockedSettlementTypes, this.colonization);
  });
  readonly editing = signal<FundedSettlerAllocation | null>(null);
  readonly saved = this.drafts.saved;
  readonly status = this.drafts.status;
  private readonly draftId = this.drafts.id;
  private readonly contextKey = computed(() => `${this.state.timelineRevision()}:${this.state.planetId()}`);
  private readonly selectionKey = computed(() => JSON.stringify([this.state.planetId(),
    this.state.settlement() ? 'settlement' : 'region',
    this.state.settlement()?.id ?? this.state.selectedRegion()?.id ?? null]));
  private readonly editContextKey = signal('');
  private readonly editSelectionKey = signal('');
  private lastSelection = '';
  private lastContext = '';
  private contextError = false;
  readonly environment = computed(() => {
    const edited = this.editing()?.target;
    const lookup = this.state.currentProjection();
    const prepared = this.state.selectedPreparation()?.founding?.environment ?? null;
    return getSettlerTransportFoundingEnvironment({
      planetId: this.state.planetId(), selectedRegionId: this.state.selectedRegion()?.id ?? null,
      editedEnvironment: edited?.kind === 'ordinary_founding' && !this.hasSelectionChanged()
        ? edited.environment : null,
      preparedEnvironment: prepared,
      projectedSurfaceState: lookup?.status === 'available' ? lookup.projection.surfaceState : null,
      selectedEnvironment: this.selectedEnvironment(), landingEnvironments: this.landingEnvironments(),
    });
  });
  readonly focuses = computed(() => {
    const environment = this.environment();
    return environment ? this.data.getColonizationSettlementFocuses().filter(item =>
      isSettlementFocusPermitted(item, this.state.planetId(), environment)) : [];
  });
  readonly presets = computed(() => this.state.tuning().investmentPresets);
  readonly isFounding = computed(() => this.editing()
    ? this.hasSelectionChanged() ? !this.state.settlement()
      : this.editing()?.target.kind === 'ordinary_founding' : !this.state.settlement());
  readonly minimum = computed(() => this.isFounding()
    ? this.state.tuning().minimumFoundingSettlers : this.state.tuning().settlerStep);
  readonly target = computed<PreparedSettlerTarget | null>(() => {
    const edited = this.editing();
    return buildSettlerTransportTarget({
      edited, editedTargetSupported: edited ? this.isSupportedTarget(edited.target) : false,
      hasSelectionChanged: this.hasSelectionChanged(), settlement: this.state.settlement(),
      planetId: this.state.planetId(), selectedRegionId: this.state.selectedRegion()?.id ?? null,
      environment: this.environment(), focus: this.focus(),
      focusPermitted: this.focuses().some(item => item.id === this.focus()),
      preset: this.preset(), name: this.name(), draftId: this.draftId(),
    });
  });
  readonly quote = computed(() => {
    this.gameState.colonization();
    this.gameState.completedTechs();
    this.state.gameYear();
    const target = this.target(), settlers = this.settlers();
    return !this.saved() && target && this.state.planetState().isUnlocked &&
      Number.isSafeInteger(settlers) && settlers >= this.minimum() &&
      settlers % this.state.tuning().settlerStep === 0 ? this.transport.quote(target, settlers) : null;
  });
  readonly formatPopulation = formatColonizationPopulation;
  readonly formatCost = formatColonizationCost;
  readonly arrivalYear = Math.ceil;
  constructor() {
    effect(() => {
      const context = this.contextKey(), selection = this.selectionKey(), edited = this.editing(), revision = this.state.timelineRevision();
      untracked(() => {
        if (selection !== this.lastSelection) this.selectedEnvironment.set(null);
        if (selection !== this.lastSelection || context !== this.lastContext) this.confirmation.close();
        this.lastSelection = selection; this.lastContext = context;
        if (edited && context !== this.editContextKey()) this.newDraft();
        else if (!edited) this.drafts.enter(revision, selection, this.minimum());
        if (this.contextError) { this.contextError = false; this.status.set('Our selection or timeline changed. We review our allocation.'); }
      });
    });
  }
  newDraft(): void {
    this.confirmation.close();
    this.editing.set(null); this.drafts.enter(this.state.timelineRevision(), this.selectionKey(), this.minimum());
    this.drafts.reset(this.minimum());
  }
  edit(item: FundedSettlerAllocation): void {
    if (item.target.kind === 'cloud_project' || !this.isSupportedTarget(item.target)) return;
    this.confirmation.close();
    this.drafts.suspend();
    this.editing.set(item);
    this.editContextKey.set(this.contextKey()); this.editSelectionKey.set(this.selectionKey());
    this.draftId.set(item.id);
    this.settlers.set(item.settlers);
    if (item.target.kind === 'ordinary_founding') {
      this.name.set(item.target.settlementName);
      this.focus.set(item.target.primaryFocus);
      this.preset.set(item.target.investmentPresetId);
    }
    this.saved.set(false);
    this.status.set('');
  }
  reserve(): void {
    if (!this.isCurrentContext()) return;
    const target = this.target(), cost = this.quote();
    if (!target || cost === null || this.saved() || this.confirmation.pending()) return;
    if (target.kind === 'ordinary_founding') {
      this.confirmation.open(this.draftId(), target, this.settlers(), cost, this.contextKey());
      return;
    }
    const accepted = this.transport.commit(this.draftId(), target, this.settlers(), cost);
    this.showReservationResult(accepted ? 'accepted' : 'rejected');
  }
  confirmFounding(): void {
    if (!this.isCurrentContext()) return;
    this.showReservationResult(this.confirmation.confirm(this.draftId(), this.target(), this.settlers(),
      this.quote(), this.contextKey()));
  }
  private showReservationResult(result: 'accepted' | 'stale' | 'rejected'): void {
    if (result === 'accepted') this.saved.set(true);
    this.status.set(result === 'stale' ? 'Our draft or quote changed. We review it before confirming.'
      : result === 'accepted' ? 'We reserve this allocation on Earth; we have not paid for a flight.'
      : 'We cannot reserve this allocation. We review our target, settlers and current funding.');
  }
  cancel(item: FundedSettlerAllocation): void {
    if (item.target.kind === 'cloud_project' || !this.isSupportedTarget(item.target)) return;
    const accepted = this.transport.cancel(item.id);
    if (accepted && this.editing()?.id === item.id) this.newDraft();
    this.status.set(accepted ? 'We release this reservation; our settlers remain on Earth.'
      : 'We cannot cancel this allocation; we review its current status.');
  }
  launch(item: FundedSettlerAllocation): void {
    if (!this.fusionReady() || !this.isSupportedTarget(item.target) ||
        item.target.kind === 'cloud_project' && !this.cloudProjectReady(item.target)) return;
    this.status.set(this.transport.launchFusion(item.id)
      ? 'We launch our funded fusion flight; our settlers are now in transit.'
      : 'We cannot launch this allocation; we retain it for review.');
  }
  cloudProjectReady(target: PreparedSettlerTarget): boolean {
    return isCloudProjectReady(target, this.gameState.colonization());
  }
  isSupportedTarget(target: PreparedSettlerTarget): boolean {
    return isSupportedSettlerTarget(target, this.gameState.colonization());
  }
  targetName(target: PreparedSettlerTarget): string {
    return getSettlerTransportTargetName(target, this.gameState.colonization());
  }
  onSettlers(event: Event): void { if (event.target instanceof HTMLInputElement) this.settlers.set(event.target.valueAsNumber); }
  onName(event: Event): void { if (event.target instanceof HTMLInputElement) this.name.set(event.target.value); }
  private isCurrentContext(): boolean {
    const current = this.lastSelection === this.selectionKey() && this.lastContext === this.contextKey();
    if (!current) { this.confirmation.close(); this.contextError = true; }
    return current;
  }
  private hasSelectionChanged(): boolean { return !!this.editing() && this.selectionKey() !== this.editSelectionKey(); }
}
