import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import type { ColonizationPreparedDetail } from './colonization-preparation.model';
import type { SettlementFocusDefinition } from '@app/core/models/colonization-focus.model';
import { formatColonizationPopulation, formatColonizationStars } from './colonization-display';
import { formatColonizationPercent } from './colonization-preparation-display';

@Component({
  selector: 'app-colonization-prepared-detail', standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './colonization-prepared-detail.component.html',
  styleUrl: './colonization-prepared-detail.component.scss',
})
export class ColonizationPreparedDetailComponent {
  readonly detail = input<ColonizationPreparedDetail | null>(null);
  readonly focuses = input<readonly SettlementFocusDefinition[]>([]);
  readonly illustrationVisible = signal(true);
  readonly forecast = computed(() => {
    const detail = this.detail();
    return detail && (detail.kind === 'region' || detail.kind === 'site' || detail.kind === 'settlement')
      ? detail.forecast : null;
  });
  readonly illustration = computed(() => {
    const path = this.forecast()?.illustrationPath;
    // Prepared artwork stays local; absent authoring never causes a guessed biome illustration.
    return path?.startsWith('/assets/') && !path.includes('..') ? path : null;
  });
  readonly whole = formatColonizationPopulation;
  readonly stars = formatColonizationStars;
  readonly percent = formatColonizationPercent;
  focusLabel(id: string): string {
    return this.focuses().find(focus => focus.id === id)?.label ?? id;
  }
}