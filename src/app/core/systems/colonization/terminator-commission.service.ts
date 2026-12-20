import { Injectable, inject } from '@angular/core';
import { DataService } from '../../services/data.service';
import { GameStateService } from '../../services/game-state.service';
import { SimulationCommandBoundaryService } from '../simulation-command-boundary.service';

/** Player-command boundary for the single, atomically funded Terminator base project. */
@Injectable({ providedIn: 'root' })
export class TerminatorCommissionService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly commandBoundary = inject(SimulationCommandBoundaryService);

  start(projectId: string, cityId: string, name: string): boolean {
    if (!this.commandBoundary.synchronize()) return false;
    const prepared = this.data.getColonizationContractDefinitions().terminator;
    if (!prepared) return false;
    return this.gameState.startVenusTerminatorCommission({
      kind: 'terminator_commission',
      funding: 'unfunded',
      projectId,
      cityId,
      planetId: 'venus',
      routeId: prepared.definition.routeId,
      claimedYear: this.gameState.gameYear(),
      name,
    });
  }
}
