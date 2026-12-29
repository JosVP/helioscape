import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import type { CloudSettlementBuoyancyChoice } from '@app/core/models';
import { ColonizationPanelStateService } from './colonization-panel-state.service';
import { ColonizationPanelActionsService } from './colonization-panel-actions.service';
import { ColonizationSecondaryFocusControlsService } from './colonization-secondary-focus-controls.service';
import { VenusTransitionPanelComponent } from './venus-transition-panel.component';
import { ColonizationProjectionSelectorComponent } from './colonization-projection-selector.component';
import { ColonizationRatingBarComponent } from './colonization-rating-bar.component';
import { formatColonizationPopulation, formatColonizationStage,
  formatColonizationTonnes, formatProjectionSurfaceLabel } from './colonization-display';
import { formatColonizationPercent } from './colonization-preparation-display';
import { ColonizationPanelRegionScaleService } from './colonization-panel-region-scale.service';

@Component({
  selector: 'app-colonization-settlement-detail',
  standalone: true,
  imports: [VenusTransitionPanelComponent, ColonizationProjectionSelectorComponent, ColonizationRatingBarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './colonization-settlement-detail.component.html',
  styleUrl: './colonization-settlement-detail.component.scss',
})
export class ColonizationSettlementDetailComponent {
  readonly state = inject(ColonizationPanelStateService);
  readonly regionScale = inject(ColonizationPanelRegionScaleService);
  readonly actions = inject(ColonizationPanelActionsService);
  readonly secondaryFocus = inject(ColonizationSecondaryFocusControlsService);
  readonly formatPopulation = formatColonizationPopulation;
  readonly formatStage = formatColonizationStage;
  readonly formatTonnes = formatColonizationTonnes;
  readonly surfaceLabel = formatProjectionSurfaceLabel;
  readonly percent = formatColonizationPercent;

  chooseBuoyancy(choice: CloudSettlementBuoyancyChoice): void {
    if (this.state.chooseBuoyancy(choice)) this.actions.actionStatus.set(choice === 'active_lift'
      ? 'We commit 75 GW critical supply.' : 'We record our future transition.');
  }

  activateSecondaryFocus(focus: 'agriculture' | 'mining' | 'city'): void {
    this.secondaryFocus.activate(focus);
  }
}