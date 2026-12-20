import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { makePlanetBioState, makeQueueEntry } from './mercury-build.service.spec-helpers';
import { setup } from './mercury-build.service.spec-setup';

describe('MercuryBuildService delivered bio components', () => {
  beforeEach(() => TestBed.resetTestingModule());
  function dispatch(componentId: string, progressYears = 39, totalYears = 40) {
    const context = setup([], { queue: [makeQueueEntry({ componentId, progressYears, totalYears })],
      bioPhases: { mars: makePlanetBioState() } });
    for (let month = 1; month <= 12; month += 1) context.service.processMonth(2033, month);
    expect(context.gameState.applyComponentArrival).not.toHaveBeenCalled();
    expect(context.gameState.bioPhases()['mars']).toEqual(makePlanetBioState());
    expect(context.gameState.mercuryComponentDeliveries()).toHaveLength(1);
    return context;
  }
  it('sets odnBuilt when odn delivery arrives', () => {
    const { service, gameState } = dispatch('odn');
    for (let month = 1; month <= 12; month += 1) service.processMonth(2034, month);
    expect(gameState.applyComponentArrival).toHaveBeenCalledWith('mars', 'odn');
    expect(gameState.bioPhases()['mars'].odnBuilt).toBe(true);
    expect(gameState.mercuryComponentDeliveries()).toEqual([]);
  });
  it('increments atmosphericCatalystShipsBuilt when catalyst ship arrives', () => {
    const { service, gameState } = dispatch('atmosphericCatalystShip', 34, 35);
    for (let month = 1; month <= 12; month += 1) service.processMonth(2034, month);
    expect(gameState.bioPhases()['mars'].atmosphericCatalystShipsBuilt).toBe(1);
  });
  it('increments bioreactorBatchesActive when bioreactor arrives', () => {
    const { service, gameState } = dispatch('bioreactor', 24, 25);
    for (let month = 1; month <= 12; month += 1) service.processMonth(2034, month);
    expect(gameState.bioPhases()['mars'].bioreactorBatchesActive).toBe(1);
  });
  it('emits component ID after applying bio-state on delivery, never at fabrication', () => {
    const { service, gameState, eventBus } = setup([], {
      queue: [makeQueueEntry({ progressYears: 39 })], bioPhases: { mars: makePlanetBioState() },
    });
    const emitted: string[] = [];
    const subscription = eventBus.mercuryBuildCompleted$.subscribe((id) => {
      expect(gameState.bioPhases()['mars'].odnBuilt).toBe(true);
      expect(gameState.applyComponentArrival).toHaveBeenCalledWith('mars', 'odn');
      emitted.push(id);
    });
    try {
      for (let month = 1; month <= 12; month += 1) service.processMonth(2033, month);
      expect(emitted).toEqual([]);
      for (let month = 1; month <= 12; month += 1) service.processMonth(2034, month);
      expect(emitted).toEqual(['odn']);
    } finally { subscription.unsubscribe(); }
  });
});