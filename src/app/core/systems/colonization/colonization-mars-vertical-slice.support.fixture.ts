import { TestBed } from '@angular/core/testing';
import type { ColonizationService } from '../colonization.service';
import type { GameStateService } from '../../services/game-state.service';
import type { FoundingRequest } from '../../models/colonization.model';
import type { RegionProjection } from '../../models/colonization-projection.model';

export function launchAndWait(game: GameStateService, allocationId: string): void {
  if (!game.launchSettlerTransport(allocationId, game.gameYear(), 'fusion')) {
    throw new Error(`Could not launch funded Mars allocation "${allocationId}"`);
  }
  const transit = game.colonization().mars.earthSettlerTransits
    .find(item => item.allocationId === allocationId);
  if (!transit) throw new Error(`Missing launched Mars allocation "${allocationId}"`);
  while (game.gameYear() < transit.arrivalYear) {
    game.advanceYear();
    TestBed.tick();
  }
}

export function foundAndWait(game: GameStateService, colonization: ColonizationService,
  request: FoundingRequest): void {
  if (!colonization.startFounding(request)) throw new Error(`Could not found "${request.settlementId}"`);
  const allocation = game.colonization().earthSettlerPool.allocations.find(item =>
    item.target.kind === 'ordinary_founding' && item.target.settlementId === request.settlementId);
  if (!allocation) throw new Error(`Missing funded founding "${request.settlementId}"`);
  launchAndWait(game, allocation.id);
}

export function growAndWait(game: GameStateService, allocationId: string, settlementId: string,
  settlers: number): void {
  const target = { kind: 'existing_settlement', planetId: 'mars', settlementId } as const;
  const quote = game.quoteSettlerTransport(target, settlers);
  if (!quote || !game.reserveSettlerTransport(allocationId, target, settlers, quote)) {
    throw new Error(`Could not reserve Mars growth "${allocationId}"`);
  }
  launchAndWait(game, allocationId);
}

export function foundingEnvironment(surfaceState: RegionProjection['surfaceState']):
  'surface' | 'coastal' | null {
  if (surfaceState === 'submerged') return null;
  return surfaceState === 'coastal' ? 'coastal' : 'surface';
}
