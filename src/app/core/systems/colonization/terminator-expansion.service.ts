import { Injectable, inject } from '@angular/core';
import { DataService } from '../../services/data.service';
import { GameStateService } from '../../services/game-state.service';
import { SimulationCommandBoundaryService } from '../simulation-command-boundary.service';

/** Player-command boundary for one atomically funded Terminator capacity module. */
@Injectable({ providedIn: 'root' })
export class TerminatorExpansionService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly commandBoundary = inject(SimulationCommandBoundaryService);

  start(projectId: string): boolean {
    const definition = this.data.getColonizationContractDefinitions().terminator?.definition;
    const expectedCost = definition ? this.gameState.quoteMercuryPayment(definition.expansion.mercuryCost) : null;
    if (!this.commandBoundary.synchronize()) return false;
    const cities = Object.values(this.gameState.colonization().venus.terminatorCities);
    const city = cities.length === 1 ? cities[0] : undefined;
    if (!definition || !city || !expectedCost) return false;
    return this.gameState.startVenusTerminatorExpansion({
      kind: 'terminator_expansion',
      funding: 'unfunded',
      projectId,
      cityId: city.id,
      planetId: 'venus',
      routeId: definition.routeId,
      claimedYear: this.gameState.gameYear(),
    }, expectedCost);
  }
}
