import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ColonizationEconomyService } from '@app/core/systems/colonization-economy.service';
import type { PlanetEconomyQuery } from '@app/core/models/colonization-economy-query.model';
import type { ResourceStore } from '@app/core/models';
import { COLONY_RESOURCE_LABELS, formatColonizationPercent } from './colonization-preparation-display';
import { formatColonizationCost, formatColonizationPopulation } from './colonization-display';
import { getColonizationEconomyDisplay } from './colonization-economy-display';

@Component({
  selector: 'app-colonization-economy-read', standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './colonization-economy-read.component.html',
  styleUrl: './colonization-economy-read.component.scss',
})
export class ColonizationEconomyReadComponent {
  private readonly economy = inject(ColonizationEconomyService);
  readonly query = input<PlanetEconomyQuery | null>(null);
  readonly live = input(false);
  readonly importPayment = input<Readonly<ResourceStore> | null>(null);
  readonly importStatus = input<string | null>(null);
  readonly result = computed(() => this.query() ? this.economy.getPlanetEconomy(this.query()) : null);
  readonly ready = computed(() => {
    const result = this.result();
    return result?.status === 'ready' ? result : null;
  });
  readonly reason = computed(() => {
    const result = this.result();
    return result && result.status !== 'ready' ? result.reason.replaceAll('_', ' ')
      : this.live() ? 'current economy facts are unavailable' : 'authoritative annual economy is not active';
  });
  readonly rows = computed(() => {
    const ready = this.ready(), ratio = this.query()?.economyTuning?.reserveCapacityConsumptionRatio;
    return ready && ratio !== undefined ? getColonizationEconomyDisplay(ready, ratio) : [];
  });
  readonly labels = COLONY_RESOURCE_LABELS;
  readonly whole = formatColonizationPopulation;
  readonly percent = formatColonizationPercent;
  readonly cost = formatColonizationCost;
}