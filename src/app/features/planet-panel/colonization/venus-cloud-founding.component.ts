import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ColonizationPanelActionsService } from './colonization-panel-actions.service';
import { formatColonizationCost } from './colonization-display';

@Component({
  selector: 'app-venus-cloud-founding',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './venus-cloud-founding.component.html',
  styleUrl: './venus-cloud-founding.component.scss',
})
export class VenusCloudFoundingComponent {
  readonly actions = inject(ColonizationPanelActionsService);
  readonly formatCost = formatColonizationCost;
}
