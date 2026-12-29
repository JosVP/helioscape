import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DebugService } from '@app/core/services/debug.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { GameStateService } from '@app/core/services/game-state.service';

@Component({
  selector: 'app-time-controls',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './time-controls.component.html',
  styleUrl: './time-controls.component.scss',
})
export class TimeControlsComponent {
  private readonly gameLoop = inject(GameLoopService);
  private readonly gameState = inject(GameStateService);
  readonly debug = inject(DebugService);

  readonly gameSpeed = this.gameState.gameSpeed;
  readonly isFirstPlaythrough = this.gameState.isFirstPlaythrough;

  changeSpeed(select: HTMLSelectElement): void {
    const speed = Number(select.value);
    const debugEnabled = this.debug.enableTimeControl();
    if (
      (speed === 1 || speed === 4 || speed === 10 || speed === 25) &&
      !(speed === 4 && this.isFirstPlaythrough() && !debugEnabled) &&
      !((speed === 10 || speed === 25) && !debugEnabled)
    ) {
      this.gameLoop.setSpeed(speed);
      return;
    }
    select.value = String(this.gameSpeed());
    console.warn('Cannot select unavailable game speed.');
  }
}
