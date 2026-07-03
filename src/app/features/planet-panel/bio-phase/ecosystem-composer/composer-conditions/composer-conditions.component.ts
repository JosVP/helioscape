import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { PhysicalConditionTargets } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';

interface ConditionRow {
  label: string;
  value: string;
  status: 'good' | 'warn' | 'bad';
}

function toStatus(value: number, low: number, high: number): 'good' | 'warn' | 'bad' {
  if (value >= low && value <= high) return 'good';
  if (value >= low * 0.5 || value <= high * 1.5) return 'warn';
  return 'bad';
}

function buildRows(c: PhysicalConditionTargets): ConditionRow[] {
  return [
    {
      label: 'Temperature',
      value: `${c.temperatureCelsius.toFixed(0)}°C`,
      status: toStatus(c.temperatureCelsius, -10, 50),
    },
    {
      label: 'Pressure',
      value: `${c.pressureAtm.toFixed(2)} atm`,
      status: toStatus(c.pressureAtm, 0.3, 3),
    },
    {
      label: 'Ocean Coverage',
      value: `${c.oceanCoveragePercent.toFixed(0)}%`,
      status: c.oceanCoveragePercent > 5 ? 'good' : c.oceanCoveragePercent > 0 ? 'warn' : 'bad',
    },
    {
      label: 'O₂',
      value: `${c.o2Percent.toFixed(1)}%`,
      status: toStatus(c.o2Percent, 15, 30),
    },
    {
      label: 'CO₂',
      value: `${c.co2Percent.toFixed(1)}%`,
      status: c.co2Percent < 1 ? 'good' : c.co2Percent < 5 ? 'warn' : 'bad',
    },
  ];
}

@Component({
  selector: 'app-composer-conditions',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [],
  templateUrl: './composer-conditions.component.html',
  styleUrl: './composer-conditions.component.scss',
})
export class ComposerConditionsComponent {
  readonly planetId = input.required<string>();

  private readonly gameState = inject(GameStateService);
  private readonly terraformingService = inject(TerraformingService);

  readonly conditionRows = computed<ConditionRow[]>(() => {
    const conditions = this.terraformingService.getConditions(
      this.planetId(),
      this.gameState.gameYear(),
    );
    if (!conditions) return [];
    return buildRows(conditions);
  });
}
