import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ColonizationMilestoneService } from '@app/core/systems/colonization-milestone.service';
import type { ColonizationMilestoneQuery } from '@app/core/models/colonization-milestone-query.model';
import type { ColonizationMilestoneHistory } from '@app/core/models/colonization-milestone.model';
import { formatMilestoneCondition, formatMilestoneCurrent } from './colonization-preparation-display';
import { formatColonizationPopulation } from './colonization-display';

@Component({
  selector: 'app-colonization-civilization-checklist', standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './colonization-civilization-checklist.component.html',
  styleUrl: './colonization-civilization-checklist.component.scss',
})
export class ColonizationCivilizationChecklistComponent {
  private readonly milestones = inject(ColonizationMilestoneService);
  readonly query = input<ColonizationMilestoneQuery | null>(null);
  readonly live = input(false);
  readonly history = input<ColonizationMilestoneHistory | null>(null);
  readonly result = computed(() => this.query() ? this.milestones.evaluate(this.query()) : null);
  readonly read = computed(() => {
    const result = this.result();
    return result?.status === 'evaluated' ? result : null;
  });
  readonly achievement = computed(() => this.history()?.civilizationAchievement
    ?? this.read()?.achievement ?? null);
  readonly conditionLabel = formatMilestoneCondition;
  readonly conditionCurrent = formatMilestoneCurrent;
  readonly whole = formatColonizationPopulation;
}