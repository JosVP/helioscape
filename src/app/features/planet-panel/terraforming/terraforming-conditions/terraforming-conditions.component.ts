import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';

@Component({
  selector: 'app-terraforming-conditions',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe],
  templateUrl: './terraforming-conditions.component.html',
  styleUrl: './terraforming-conditions.component.scss',
})
export class TerraformingConditionsComponent {
  private readonly gameState = inject(GameStateService);
  private readonly terraformingService = inject(TerraformingService);

  readonly planetId = input.required<string>();

  readonly conditions = computed(() =>
    this.terraformingService.getConditions(this.planetId(), this.gameState.gameYear()),
  );
}
