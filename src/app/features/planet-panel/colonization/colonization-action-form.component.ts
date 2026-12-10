import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog.component';
import { formatColonizationPercent } from './colonization-preparation-display';
import { ColonizationPanelActionsService } from './colonization-panel-actions.service';
import { formatColonizationCost, formatColonizationPopulation,
  formatColonizationStage } from './colonization-display';

@Component({
  selector: 'app-colonization-action-form',
  standalone: true,
  imports: [ConfirmDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './colonization-action-form.component.html',
  styleUrl: './colonization-action-form.component.scss',
})
export class ColonizationActionFormComponent {
  readonly actions = inject(ColonizationPanelActionsService);
  readonly state = this.actions.state;
  readonly formatPopulation = formatColonizationPopulation;
  readonly formatCost = formatColonizationCost;
  readonly formatStage = formatColonizationStage;
  readonly percent = formatColonizationPercent;
}