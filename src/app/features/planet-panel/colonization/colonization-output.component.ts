import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { ColonizationAnnualPlanetActuals } from '@app/core/models/mercury-annual-resource-ledger.model';
import { formatColonizationTonnes } from './colonization-display';

@Component({
  selector: 'app-colonization-output',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './colonization-output.component.html',
  styleUrl: './colonization-output.component.scss',
})
export class ColonizationOutputComponent {
  readonly actuals = input.required<ColonizationAnnualPlanetActuals | null>();
  readonly formatTonnes = formatColonizationTonnes;
}
