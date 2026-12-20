import { Injectable, inject } from '@angular/core';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { SimulationYearCoordinatorService } from './simulation-year-coordinator.service';

/** Flushes elapsed time before commands change inputs used by simulation work. */
@Injectable({ providedIn: 'root' })
export class SimulationCommandBoundaryService {
  private readonly gameLoop = inject(GameLoopService);
  private readonly coordinator = inject(SimulationYearCoordinatorService);

  synchronize(): boolean {
    if (this.coordinator.isProcessing) return true;
    const shouldStop = (): boolean => this.gameLoop.isPauseReasonActive('phase-choice');
    if (shouldStop()) return false;
    this.gameLoop.flushClock();
    this.coordinator.synchronize(shouldStop);
    this.coordinator.drainPendingMonths(shouldStop);
    return !shouldStop();
  }
}
