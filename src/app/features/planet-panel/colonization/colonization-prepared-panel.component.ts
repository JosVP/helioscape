import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import type { ColonizationPanelPreparation } from './colonization-preparation.model';
import { ColonizationPreparedDetailComponent } from './colonization-prepared-detail.component';
import { ColonizationEconomyReadComponent } from './colonization-economy-read.component';
import { ColonizationCivilizationChecklistComponent } from './colonization-civilization-checklist.component';

@Component({
  selector: 'app-colonization-prepared-panel', standalone: true,
  imports: [ColonizationPreparedDetailComponent, ColonizationEconomyReadComponent,
    ColonizationCivilizationChecklistComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './colonization-prepared-panel.component.html',
  styleUrl: './colonization-prepared-panel.component.scss',
})
export class ColonizationPreparedPanelComponent {
  readonly model = input<ColonizationPanelPreparation | null>(null);
  readonly firstRegionAvailable = input(true);
  readonly regionSelected = output<string>();
  readonly suggestionsVisible = signal(true);
  readonly suggestions = computed(() => {
    const model = this.model();
    return this.firstRegionAvailable() && model?.suggestionsApproved && model.firstRegionContext === 'surface'
      ? model.suggestions.filter(item => item.metadata.planetId === model.planetId)
        .sort((a, b) => a.metadata.order - b.metadata.order) : [];
  });
}