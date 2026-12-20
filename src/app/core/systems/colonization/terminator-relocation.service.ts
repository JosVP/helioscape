import { Injectable, inject } from '@angular/core';
import type { PreparedTerminatorRelocationClaim, ResourceStore,
  TerminatorRelocationAllocation } from '../../models';
import type { PreparedSettlerTarget } from '../../models/colonization-settler.model';
import { GameStateService } from '../../services/game-state.service';
import { SimulationCommandBoundaryService } from '../simulation-command-boundary.service';

/** Synchronized player commands and quotes for the one-time Terminator relocation. */
@Injectable({ providedIn: 'root' })
export class TerminatorRelocationService {
  private readonly gameState = inject(GameStateService);
  private readonly boundary = inject(SimulationCommandBoundaryService);

  quoteAllocation(target: PreparedSettlerTarget, residents: number): Readonly<ResourceStore> | null {
    return this.gameState.quoteVenusTerminatorRelocationAllocation(target, residents);
  }

  quote(cityId: string, allocations: readonly TerminatorRelocationAllocation[]):
    Readonly<ResourceStore> | null {
    return this.gameState.quoteVenusTerminatorRelocation(cityId, allocations);
  }

  start(claim: PreparedTerminatorRelocationClaim): boolean {
    return this.boundary.synchronize() && this.gameState.startVenusTerminatorRelocation(claim);
  }
}
