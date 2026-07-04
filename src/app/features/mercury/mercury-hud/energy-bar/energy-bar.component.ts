import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { GameStateService } from '@app/core/services/game-state.service';

@Component({
  selector: 'app-mercury-energy-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe],
  templateUrl: './energy-bar.component.html',
  styleUrl: './energy-bar.component.scss',
})
export class MercuryEnergyBarComponent {
  private readonly gameState = inject(GameStateService);

  readonly power = this.gameState.mercuryLocalPower;

  readonly ratio = computed(() => {
    const { producedGw, consumedGw } = this.power();
    if (producedGw <= 0) {
      return consumedGw > 0 ? 1 : 0;
    }
    return Math.max(0, Math.min(1, consumedGw / producedGw));
  });

  readonly isOverdrawn = computed(() => {
    const { producedGw, consumedGw } = this.power();
    return consumedGw > producedGw;
  });

  readonly barStyle = computed(() => ({
    '--bar-width': `${this.ratio() * 100}%`,
  }));
}
