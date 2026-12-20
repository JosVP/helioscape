import { Injectable, inject } from '@angular/core';
import type { ResourceStore } from '@app/core/models';
import type { PreparedSettlerTarget } from '../models/colonization-settler.model';
import { GameStateService } from '../services/game-state.service';
import { SimulationCommandBoundaryService } from './simulation-command-boundary.service';

@Injectable({ providedIn: 'root' })
export class SettlerTransportService {
  private readonly state = inject(GameStateService);
  private readonly boundary = inject(SimulationCommandBoundaryService);

  quote(target: PreparedSettlerTarget, settlers: number): Readonly<ResourceStore> | null {
    return this.state.quoteSettlerTransport(target, settlers);
  }

  commit(id: string, target: PreparedSettlerTarget, settlers: number,
    expectedCost: Readonly<ResourceStore>): boolean {
    return this.boundary.synchronize() &&
      this.state.reserveSettlerTransport(id, target, settlers, expectedCost);
  }

  cancel(id: string): boolean {
    return this.boundary.synchronize() && this.state.cancelSettlerTransport(id);
  }

  launchFusion(id: string): boolean {
    return this.boundary.synchronize() && this.state.launchSettlerTransport(id, this.state.gameYear(), 'fusion');
  }
}
