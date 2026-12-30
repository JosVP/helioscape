import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { completedInfrastructureFlag } from './terraforming/terraforming-infrastructure';
import { advanceMercuryMonths, queueMercuryMonths, drainMercuryMonths,
  setupMercuryYear } from './mercury-build-year.spec-fixtures';

afterEach(() => { TestBed.resetTestingModule(); vi.restoreAllMocks(); });

describe('Real Mercury owner chronological annual work', () => {
  function run(coalesced: boolean) {
    const test = setupMercuryYear();
    const { state, origin, processor } = test;
    const baseline = state.serialise();
    const observations: { year: number; delivered: boolean; clock: number }[] = [];
    const process = processor.processYear.bind(processor);
    vi.spyOn(processor, 'processYear').mockImplementation(year => {
      const delivered = state.earthFlags()[completedInfrastructureFlag('mars', 'bioreactor')] === true;
      observations.push({ year, delivered, clock: state.gameYear() });
      process(year);
    });
    TestBed.tick();
    expect(state.serialise()).toEqual(baseline);
    for (let index = 0; index < 4; index += 1) {
      queueMercuryMonths(state, 12);
      if (!coalesced) drainMercuryMonths();
    }
    if (coalesced) drainMercuryMonths();
    expect(observations.map(row => row.year)).toEqual([origin + 1, origin + 2, origin + 3, origin + 4]);
    expect(observations.map(row => row.delivered)).toEqual([false, false, false, true]);
    // The bioreactor arrives at Y+4's opening boundary, before that year's annual observer.
    expect(state.earthFlags()[completedInfrastructureFlag('mars', 'bioreactor')]).toBe(true);
    expect(state.mercuryBuildings().map(building => building.commissionedYear))
      .toEqual([origin + 1, origin + 2]);
    expect(state.mercuryMiners()).toEqual({ poolCount: 1, assignments: { mine_z1_a: 1 } });
    // Authored rig 5/year, factory 2/year after commissioning; no retrospective multiplier.
    expect(state.mercuryResources()).toEqual({ commonOre: 126, rareMetals: 100, polarVolatiles: 100 });
    expect(state.mercuryBuildQueue()).toEqual([]);
    expect(state.mercuryComponentDeliveries()).toEqual([{
      id: `precipitationEngine:mars:${origin + 4}:0:1`, componentId: 'precipitationEngine',
      targetPlanet: 'mars', launchedYear: origin + 4, launchedMonth: 0,
      arrivalYear: origin + 5, arrivalMonth: 0, projectId: undefined,
    }]);
    TestBed.tick();
    expect(processor.processYear).toHaveBeenCalledTimes(4);
    const result = state.serialise();
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    return result;
  }

  it('matches unit and coalesced years with fixed external inputs', () => {
    expect(run(true)).toEqual(run(false));
  });

  it('processes historical years without overriding the real root clock', () => {
    const { state, processor, origin } = setupMercuryYear();
    state.advanceYear();
    state.advanceYear();
    const finalYear = state.gameYear();
    for (let month = 1; month <= 12; month += 1) processor.processMonth(origin, month);
    expect(state.gameYear()).toBe(finalYear);
    expect(state.mercuryBuildings()[0]?.commissionedYear).toBe(origin + 1);
    expect(state.mercuryComponentDeliveries()[0]?.launchedYear).toBe(origin + 1);
    expect(state.mercuryBuildQueue()[0]?.progressYears).toBe(0);
  });

  it('two-argument commissioning still uses current runtime year and unlocks adjacency', () => {
    const { state, origin } = setupMercuryYear();
    state.advanceYear();
    state.updateBuildingStatus('rig', 'operational');
    expect(state.mercuryBuildings()[0]?.commissionedYear).toBe(origin + 1);
    state.placeMercuryBuilding({ id: 'adjacency-test', buildingId: 'factory', col: 49, row: 45,
      paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      status: 'building', buildProgressYears: 0, totalBuildYears: 1 }, true);
    state.updateBuildingStatus('adjacency-test', 'operational', origin - 1);
    expect(state.mercurySlotStates()['refinery_z1a_2']).toBe('available');
    expect(state.mercurySlotStates()['refinery_z1a_3']).toBe('available');
  });

  it('round-trips actual historical commissioning and launch/arrival dates exactly', () => {
    const { state, origin } = setupMercuryYear();
    advanceMercuryMonths(state, 48);
    const saved = JSON.parse(JSON.stringify(state.serialise())) as ReturnType<typeof state.serialise>;
    expect(saved.mercuryBuildings[0]?.commissionedYear).toBe(origin + 1);
    expect(saved.mercuryComponentDeliveries[0]?.launchedYear).toBe(origin + 4);
    state.reset();
    state.hydrate(saved);
    TestBed.tick();
    expect(state.serialise()).toEqual(saved);
  });

  for (const coalesced of [false, true]) {
    it(`leaves zero-transit end-year fabrication pending (coalesced=${coalesced})`, () => {
      const { state, saved, origin } = setupMercuryYear(0);
      state.hydrate({ ...saved, mercuryBuildQueue: [saved.mercuryBuildQueue[0]] });
      if (!coalesced) TestBed.tick();
      advanceMercuryMonths(state, 12);
      expect(state.mercuryComponentDeliveries()[0]?.arrivalYear).toBe(origin + 1);
      expect(state.mercuryComponentDeliveries()[0]?.arrivalMonth).toBe(1);
      expect(state.earthFlags()[completedInfrastructureFlag('mars', 'odn')]).not.toBe(true);
      advanceMercuryMonths(state, 1);
      expect(state.mercuryComponentDeliveries()).toEqual([]);
      expect(state.earthFlags()[completedInfrastructureFlag('mars', 'odn')]).toBe(true);
    });
  }
});