import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { makePlanetBioState, makeQueueEntry, makeResourceStore } from './mercury-build.service.spec-helpers';
import { setup } from './mercury-build.service.spec-setup';

describe('MercuryBuildService production ticks', () => {
  beforeEach(() => TestBed.resetTestingModule());
  it('deducts cost and adds miner to production queue', () => {
    const { service, gameState } = setup([], { buildings: [{ id: 'factory-1', buildingId: 'factory',
      col: 1, row: 1, paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      status: 'operational', buildProgressYears: 4, totalBuildYears: 4 }],
    resources: makeResourceStore({ commonOre: 5 }) });
    expect(service.trainMiner()).toBe(true);
    expect(gameState.enqueueMercuryComponent).toHaveBeenCalledWith(expect.objectContaining({
      id: expect.any(String), componentId: 'miner', targetPlanet: 'mercury',
      paidCost: makeResourceStore({ commonOre: 5 }), progressYears: 0, totalYears: 2,
    }));
    expect(gameState.addMinerToPool).not.toHaveBeenCalled();
  });
  it('adds miner to idle pool only after completion', () => {
    const { service, gameState } = setup([], { queue: [makeQueueEntry({ componentId: 'miner',
      targetPlanet: 'mercury', progressYears: 1, totalYears: 2 })] });
    for (let month = 1; month <= 12; month += 1) service.processMonth(2033, month);
    expect(gameState.addMinerToPool).toHaveBeenCalledWith(1);
    expect(gameState.shiftMercuryBuildQueue).toHaveBeenCalledTimes(1);
  });
  it('credits current resource rates each year', () => {
    const { service, gameState } = setup([], { resourceRates: makeResourceStore({ commonOre: 7 }) });
    service.processYear(2033);
    expect(gameState.updateMercuryResources).toHaveBeenCalledWith(makeResourceStore({ commonOre: 7 }));
  });
  it('does not advance empty queue', () => {
    const { service, gameState } = setup();
    service.processYear(2033);
    expect(gameState.advanceMercuryBuildProgress).not.toHaveBeenCalled();
  });
  it('increments progress of head each tick', () => {
    const { service, gameState } = setup([], { queue: [makeQueueEntry()] });
    service.processMonth(2033, 1);
    expect(gameState.advanceMercuryBuildProgress).toHaveBeenCalledTimes(1);
    expect(gameState.mercuryBuildQueue()[0].progressYears).toBe(1 / 12);
  });
  it('does not complete before totalYears', () => {
    const { service, gameState } = setup([], { queue: [makeQueueEntry({ progressYears: 38 })] });
    service.processMonth(2033, 1);
    expect(gameState.applyComponentArrival).not.toHaveBeenCalled();
    expect(gameState.addMercuryComponentDelivery).not.toHaveBeenCalled();
    expect(gameState.shiftMercuryBuildQueue).not.toHaveBeenCalled();
  });
  it('dispatches entry at totalYears but applies it only on arrival', () => {
    const { service, gameState } = setup([], { queue: [makeQueueEntry({ progressYears: 39 })],
      bioPhases: { mars: makePlanetBioState() } });
    for (let month = 1; month <= 12; month += 1) service.processMonth(2033, month);
    expect(gameState.shiftMercuryBuildQueue).toHaveBeenCalledTimes(1);
    expect(gameState.mercuryComponentDeliveries()).toEqual([expect.objectContaining({
      componentId: 'odn', targetPlanet: 'mars', launchedYear: 2034, launchedMonth: 0,
      arrivalYear: 2035, arrivalMonth: 0 })]);
    expect(gameState.applyComponentArrival).not.toHaveBeenCalled();
    for (let month = 1; month <= 12; month += 1) service.processMonth(2034, month);
    expect(gameState.applyComponentArrival).toHaveBeenCalledWith('mars', 'odn');
  });
  it('does not advance second entry in same tick', () => {
    const { service, gameState } = setup([], { queue: [makeQueueEntry(),
      makeQueueEntry({ componentId: 'bioreactor', totalYears: 25 })] });
    service.processMonth(2033, 1);
    expect(gameState.advanceMercuryBuildProgress).toHaveBeenCalledTimes(1);
    expect(gameState.mercuryBuildQueue()[1].progressYears).toBe(0);
  });
});