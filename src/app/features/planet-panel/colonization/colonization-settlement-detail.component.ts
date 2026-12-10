import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import type { CloudSettlementBuoyancyChoice } from '@app/core/models';
import { ColonizationPanelStateService } from './colonization-panel-state.service';
import { ColonizationPanelActionsService } from './colonization-panel-actions.service';
import { VenusTransitionPanelComponent } from './venus-transition-panel.component';
import { ColonizationProjectionSelectorComponent } from './colonization-projection-selector.component';
import { formatColonizationCost, formatColonizationPopulation, formatColonizationStage,
  formatColonizationStars, formatProjectionSurfaceLabel } from './colonization-display';
import { formatColonizationPercent } from './colonization-preparation-display';

@Component({
  selector: 'app-colonization-settlement-detail',
  standalone: true,
  imports: [VenusTransitionPanelComponent, ColonizationProjectionSelectorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './colonization-settlement-detail.component.html',
  styleUrl: './colonization-settlement-detail.component.scss',
})
export class ColonizationSettlementDetailComponent {
  readonly state = inject(ColonizationPanelStateService);
  readonly actions = inject(ColonizationPanelActionsService);
  readonly formatPopulation = formatColonizationPopulation;
  readonly formatStage = formatColonizationStage;
  readonly formatCost = formatColonizationCost;
  readonly stars = formatColonizationStars;
  readonly surfaceLabel = formatProjectionSurfaceLabel;
  readonly percent = formatColonizationPercent;

  chooseBuoyancy(choice: CloudSettlementBuoyancyChoice): void {
    if (this.state.chooseBuoyancy(choice)) this.actions.actionStatus.set(choice === 'active_lift'
      ? 'We commit 75 GW critical supply.' : 'We record our future transition.');
  }
}