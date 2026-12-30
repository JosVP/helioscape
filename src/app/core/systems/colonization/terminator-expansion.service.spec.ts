import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataService } from '../../services/data.service';
import { GameStateService } from '../../services/game-state.service';
import { createTerminatorCityTestRecord } from '../../testing/colonization-state-test-fixtures';
import { preparedColonizationContracts } from '../../testing/colonization-test-data';
import type { PreparedTerminatorExpansionClaim } from '../../models/colonization-prepared-terminator-claim.model';
import { SimulationCommandBoundaryService } from '../simulation-command-boundary.service';
import { TerminatorExpansionService } from './terminator-expansion.service';
import { quoteMercuryPayment } from '../../models/mercury-payment';

describe('TerminatorExpansionService', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('stops when command synchronization is denied', () => {
    const { service, boundary, game } = configure(false);

    expect(service.start('module-order')).toBe(false);
    expect(boundary.synchronize).toHaveBeenCalledOnce();
    expect(game.startVenusTerminatorExpansion).not.toHaveBeenCalled();
  });

  it('forwards the current city, route and year to the root mutation', () => {
    const { service, game, definition, cityId } = configure(true);
    game.startVenusTerminatorExpansion.mockReturnValue(true);

    expect(service.start('module-order')).toBe(true);
    expect(game.startVenusTerminatorExpansion).toHaveBeenCalledOnce();
    expect(game.startVenusTerminatorExpansion).toHaveBeenCalledWith({
      kind: 'terminator_expansion', funding: 'unfunded', projectId: 'module-order',
      cityId, planetId: 'venus', routeId: definition.routeId, claimedYear: 2040,
    } satisfies PreparedTerminatorExpansionClaim, quoteMercuryPayment(definition.expansion.mercuryCost));
  });
});

function configure(synchronize: boolean) {
  TestBed.resetTestingModule();
  const definition = preparedColonizationContracts.terminator?.definition;
  if (!definition) throw new Error('Expected prepared Terminator project definition');
  const city = createTerminatorCityTestRecord({ id: 'service-city', routeId: definition.routeId });
  const game = {
    colonization: () => ({ venus: { terminatorCities: { [city.id]: city } } }),
    gameYear: () => 2040,
    quoteMercuryPayment,
    startVenusTerminatorExpansion: vi.fn(() => false),
  };
  const boundary = { synchronize: vi.fn(() => synchronize) };
  TestBed.configureTestingModule({ providers: [
    { provide: DataService, useValue: { getColonizationContractDefinitions: () => preparedColonizationContracts } },
    { provide: GameStateService, useValue: game },
    { provide: SimulationCommandBoundaryService, useValue: boundary },
  ] });
  return {
    service: TestBed.inject(TerminatorExpansionService),
    game, boundary, definition, cityId: city.id,
  };
}
