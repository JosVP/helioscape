import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type {
  ColonizationActionEvaluation, PlanetColonizationOutput, SettlementRegionalOutput,
} from '@app/core/models';

@Component({
  selector: 'app-colonization-output',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './colonization-output.component.html',
  styleUrl: './colonization-output.component.scss',
})
export class ColonizationOutputComponent {
  readonly planetOutput = input.required<PlanetColonizationOutput>();
  readonly settlementOutput = input<SettlementRegionalOutput | null>(null);
  readonly evaluation = input<ColonizationActionEvaluation | null>(null);

  format(value: number): string { return value.toFixed(1); }
  percent(value: number): string { return `${Math.round(value * 100)}%`; }
}
