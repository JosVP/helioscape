import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import type {
  InvestmentPresetId, OrdinarySettlementEnvironment, PreparedTerminatorRelocationClaim,
  SettlementFocus, TerminatorRelocationAllocation,
} from '@app/core/models';
import type { PreparedSettlerTarget } from '@app/core/models/colonization-settler.model';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationService } from '@app/core/systems/colonization.service';
import { TerminatorRelocationService } from '@app/core/systems/colonization/terminator-relocation.service';
import { isSettlementFocusPermitted } from '@app/core/models/colonization-focus.validation';
import { getSettlerTransportLandingEnvironments } from './settler-transport-read';
import { formatColonizationCost, formatColonizationPopulation } from './colonization-display';
import { buildTerminatorRelocationTarget } from './terminator-relocation-target';

type DestinationKind = 'existing_settlement' | 'ordinary_founding';
@Component({
  selector: 'app-terminator-relocation',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './terminator-relocation.component.html',
  styleUrl: './terminator-relocation.component.scss',
})
export class TerminatorRelocationComponent {
  private readonly game = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly colonization = inject(ColonizationService);
  private readonly relocation = inject(TerminatorRelocationService);
  readonly planet = computed(() => this.game.colonization().venus);
  readonly city = computed(() => Object.values(this.planet().terminatorCities)[0] ?? null);
  readonly plan = computed(() => this.planet().terminatorRelocation);
  readonly arrivedResidents = computed(() =>
    this.plan()?.allocations.reduce((sum, item) => sum + item.arrived, 0) ?? 0);
  readonly destinations = computed(() => Object.values(this.planet().settlements)
    .filter(settlement => settlement.id !== this.city()?.id));
  readonly regions = computed(() => this.data.getColonizationPlanet('venus').regions
    .filter(region => !Object.values(this.planet().settlements).some(settlement =>
      settlement.kind === 'ordinary' && settlement.regionId === region.id)));
  readonly draftActive = signal(false);
  readonly allocations = signal<readonly TerminatorRelocationAllocation[]>([]);
  readonly destinationKind = signal<DestinationKind>('existing_settlement');
  readonly settlementId = signal('');
  readonly residents = signal(0);
  readonly name = signal('');
  readonly focus = signal<SettlementFocus | null>(null);
  readonly preset = signal<InvestmentPresetId | null>(null);
  readonly environment = signal<OrdinarySettlementEnvironment | null>(null);
  readonly regionId = signal('');
  readonly status = signal('');
  private readonly draftId = signal('');
  private readonly targetSequence = signal(0);
  private readonly draftYear = signal<number | null>(null);
  private readonly draftRevision = signal<number | null>(null);
  readonly allocated = computed(() => this.allocations().reduce((sum, item) => sum + item.residents, 0));
  readonly remaining = computed(() => Math.max(0, (this.city()?.population ?? 0) - this.allocated()));
  readonly region = computed(() => this.regions().find(item => item.id === this.regionId()) ?? null);
  readonly landingEnvironments = computed(() => {
    const region = this.region();
    return getSettlerTransportLandingEnvironments('venus', region?.id ?? null,
      this.planet().unlockedSettlementTypes, this.colonization);
  });
  readonly focuses = computed(() => {
    const environment = this.environment();
    return environment ? this.data.getColonizationSettlementFocuses().filter(item =>
      isSettlementFocusPermitted(item, 'venus', environment)) : [];
  });
  readonly presets = computed(() => this.data.getColonizationShared().investmentPresets);
  readonly target = computed<PreparedSettlerTarget | null>(() => {
    return buildTerminatorRelocationTarget({
      destinationKind: this.destinationKind(), settlementId: this.settlementId(),
      regionId: this.region()?.id ?? null, environment: this.environment(),
      eligibleEnvironments: this.landingEnvironments(), focus: this.focus(),
      permittedFocuses: this.focuses().map(item => item.id), preset: this.preset(),
      name: this.name(), draftId: this.draftId(), sequence: this.targetSequence(),
    });
  });
  readonly allocationQuote = computed(() => {
    const target = this.target();
    return target && this.residents() > 0
      ? this.relocation.quoteAllocation(target, this.residents()) : null;
  });
  readonly totalQuote = computed(() => {
    const city = this.city(), allocations = this.allocations();
    return this.draftActive() && city && this.remaining() === 0 && allocations.length > 0
      ? this.relocation.quote(city.id, allocations) : null;
  });
  readonly formatPopulation = formatColonizationPopulation;
  readonly formatCost = formatColonizationCost;
  beginDraft(): void {
    const city = this.city();
    if (!city || this.plan() !== null || city.population <= 0) return;
    this.draftActive.set(true);
    this.draftId.set(crypto.randomUUID());
    this.draftYear.set(this.game.gameYear());
    this.draftRevision.set(this.game.timelineRevision());
    this.allocations.set([]);
    this.destinationKind.set('existing_settlement');
    this.settlementId.set(this.destinations()[0]?.id ?? '');
    this.residents.set(city.population);
    this.name.set('');
    this.focus.set(null);
    this.preset.set(this.presets()[0]?.id ?? null);
    this.environment.set(null);
    this.regionId.set('');
    this.status.set('');
    this.targetSequence.set(0);
  }
  addAllocation(): void {
    const target = this.target();
    const count = this.residents();
    const city = this.city();
    const remaining = this.remaining();
    if (!this.isCurrentDraft() || !target || !city || !Number.isSafeInteger(count)
      || count <= 0 || count > this.remaining() || !this.allocationQuote()
      || this.allocations().some(item => item.target.kind === target.kind
        && (item.target.kind === 'existing_settlement'
          ? item.target.settlementId === target.settlementId
          : item.target.kind === 'ordinary_founding' && target.kind === 'ordinary_founding'
            && item.target.regionId === target.regionId))) {
      this.status.set('We cannot add this allocation. Review its target, residents and current quote.');
      return;
    }
    this.allocations.update(items => [...items, { target, residents: count, arrived: 0 }]);
    this.residents.set(remaining - count);
    this.targetSequence.update(value => value + 1);
    this.status.set('');
  }
  removeAllocation(index: number): void {
    if (!this.draftActive() || !Number.isSafeInteger(index)) return;
    const removed = this.allocations()[index];
    if (!removed) return;
    this.allocations.update(items => items.filter((_, itemIndex) => itemIndex !== index));
    this.residents.update(value => value + removed.residents);
    this.status.set('');
  }
  abortDraft(): void {
    this.draftActive.set(false);
    this.allocations.set([]);
    this.status.set('We discard the entire relocation draft; no residents or resources move.');
  }
  confirm(): void {
    const city = this.city(), cost = this.totalQuote();
    if (!this.isCurrentDraft() || !city || !cost) {
      this.status.set('Our draft or quote changed. We review it before confirming.');
      return;
    }
    const claim: PreparedTerminatorRelocationClaim = {
      id: this.draftId(), cityId: city.id, claimedYear: this.game.gameYear(),
      allocations: this.allocations(), expectedCost: cost,
    };
    if (!this.relocation.start(claim)) {
      this.status.set('We cannot confirm this relocation. We retain the draft for review.');
      return;
    }
    this.draftActive.set(false);
    this.status.set('We paid once and began the relocation. It cannot be cancelled.');
  }
  onResidents(event: Event): void { if (event.target instanceof HTMLInputElement) this.residents.set(event.target.valueAsNumber); }
  onName(event: Event): void { if (event.target instanceof HTMLInputElement) this.name.set(event.target.value); }
  onEnvironment(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      const value = event.target.value;
      const selected = this.landingEnvironments().find(item => item === value);
      if (!selected) return;
      this.environment.set(selected);
      this.focus.set(null);
    }
  }
  onFocus(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) return;
    const value = event.target.value;
    this.focus.set(this.focuses().find(item => item.id === value)?.id ?? null);
  }
  onPreset(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) return;
    const value = event.target.value;
    this.preset.set(this.presets().find(item => item.id === value)?.id ?? null);
  }
  onDestination(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) return;
    const value = event.target.value;
    this.settlementId.set(this.destinations().find(item => item.id === value)?.id ?? '');
  }
  onRegion(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) return;
    const value = event.target.value;
    this.regionId.set(this.regions().find(item => item.id === value)?.id ?? '');
    this.environment.set(null);
    this.focus.set(null);
  }
  onDestinationKind(kind: DestinationKind): void {
    this.destinationKind.set(kind);
    this.residents.set(this.remaining());
    this.status.set('');
  }
  private isCurrentDraft(): boolean {
    return this.draftActive() && this.draftYear() === this.game.gameYear()
      && this.draftRevision() === this.game.timelineRevision();
  }
}
