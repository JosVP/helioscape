import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import type { DevelopmentRequest, InvestmentPresetId, SettlementDevelopmentStage } from '@app/core/models';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationService } from '@app/core/systems/colonization.service';
import { getNextDevelopmentStage } from '@app/core/systems/colonization/colonization-economy';
import { getSettlementPopulationAtYear } from '@app/core/systems/colonization/colonization-growth';
import { VenusCloudCityService } from '@app/core/systems/colonization/venus-cloud-city.service';
import { VenusTransitionPanelComponent } from './venus-transition-panel.component';

@Component({
  selector: 'app-venus-cloud-city-panel',
  standalone: true,
  imports: [VenusTransitionPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './venus-cloud-city-panel.component.html',
  styleUrl: './venus-cloud-city-panel.component.scss',
})
export class VenusCloudCityPanelComponent {
  readonly gameState = inject(GameStateService);
  readonly data = inject(DataService);
  readonly colonization = inject(ColonizationService);
  readonly cloudCities = inject(VenusCloudCityService);
  readonly uiState = inject(ColonizationUiStateService);

  readonly name = signal('');
  readonly allocation = signal(10_000);
  readonly presetId = signal<InvestmentPresetId>('standard');
  readonly renameValue = signal('');
  readonly status = signal('Build a concentrated civilization above the hostile surface.');
  readonly tuning = computed(() => this.data.getColonizationShared());
  readonly state = computed(() => this.gameState.colonization().venus);
  readonly planetPopulation = computed(() => this.gameState.planets()['venus']?.population ?? 0);
  readonly selfSufficiency = computed(() => this.colonization.getPlanetOutput('venus').selfSufficiency);
  readonly selectedCity = computed(() => this.cloudCities.allSettlements()
    .find((city) => city.id === this.uiState.selectedSettlementId()) ?? null);
  readonly startEvaluation = computed(() => this.cloudCities.evaluateStart({
    name: this.name(), settlers: this.allocation(), investmentPresetId: this.presetId(),
  }));
  readonly nextStage = computed(() => {
    const city = this.selectedCity();
    return city ? getNextDevelopmentStage(city.developmentStage, this.tuning().developmentStages) : null;
  });
  readonly developmentEvaluation = computed(() => {
    const request = this.developmentRequest();
    return request ? this.colonization.evaluateDevelopment(request) : null;
  });
  readonly selectedOutput = computed(() => {
    const city = this.selectedCity();
    return city ? this.colonization.getSettlementOutput('venus', city.id) : null;
  });
  readonly engineeredSelfSufficiency = computed(() =>
    this.selectedOutput()?.engineeredSelfSufficiency ?? 0);
  readonly annualGrowthPercent = computed(() => {
    const city = this.selectedCity();
    if (!city || city.population <= 0) return 0;
    const next = getSettlementPopulationAtYear(city, this.gameState.gameYear() + 1,
      undefined, this.tuning());
    return (next / city.population - 1) * 100;
  });
  readonly atmosphereEra = computed(() => this.gameState.terraforming()['venus']?.currentPhaseId
    .replace('venus_', '').replaceAll('_', ' ') ?? 'pre-cooling');

  constructor() {
    effect(() => {
      const count = this.cloudCities.allSettlements().length + this.cloudCities.projects().length;
      const available = this.state().availableSettlers;
      untracked(() => {
        this.name.set(this.cloudCities.config().suggestedNames[count] ?? `Venus Cloud ${count + 1}`);
        this.allocation.set(Math.min(available, this.tuning().minimumFoundingSettlers));
      });
    });
    effect(() => {
      const city = this.selectedCity();
      untracked(() => this.renameValue.set(city?.name ?? ''));
    });
  }

  startCity(): void {
    const started = this.cloudCities.start({ name: this.name(), settlers: this.allocation(),
      investmentPresetId: this.presetId() });
    this.status.set(started ? 'Three city components queued through Mercury.'
      : this.startEvaluation().reason ?? 'City project could not start.');
  }

  develop(): void {
    const request = this.developmentRequest();
    const started = request ? this.colonization.startDevelopment(request) : false;
    this.status.set(started ? 'City development investment committed.'
      : this.developmentEvaluation()?.reasonLabel ?? 'Development could not start.');
  }

  rename(): void {
    const city = this.selectedCity();
    const renamed = city ? this.cloudCities.rename(city.id, this.renameValue()) : false;
    this.status.set(renamed ? 'City name updated.' : 'Choose a unique city name.');
  }

  chooseBuoyancy(choice: 'active_lift' | 'descent' | 'submerge'): void {
    const city = this.selectedCity();
    if (city && this.cloudCities.chooseBuoyancy(city.id, choice)) {
      this.status.set(choice === 'active_lift' ? '75 GW critical supply committed.'
        : 'Transition recorded. Destination selection opens in Venus transition era.');
    }
  }

  selectCity(id: string): void { this.uiState.selectSettlement('venus', id); }
  selectPreset(id: InvestmentPresetId): void { this.presetId.set(id); }
  onText(event: Event, target: 'name' | 'rename'): void {
    const value = event.target instanceof HTMLInputElement ? event.target.value : '';
    (target === 'name' ? this.name : this.renameValue).set(value);
  }
  onAllocation(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.allocation.set(Number(event.target.value));
  }
  formatPopulation(value: number): string { return Math.floor(value).toLocaleString(); }
  formatStage(value: SettlementDevelopmentStage): string { return value.replace('_', ' '); }
  statusLabel(value: string | null | undefined): string {
    return (value ?? 'natural_buoyancy').replaceAll('_', ' ');
  }

  private developmentRequest(): DevelopmentRequest | null {
    const city = this.selectedCity();
    const next = this.nextStage();
    if (!city || !next) return null;
    return { planetId: 'venus', settlementId: city.id,
      settlers: Math.max(this.tuning().settlerStep, next.minimumPopulation - city.population),
      investmentPresetId: this.presetId(), targetStage: next.id };
  }
}
