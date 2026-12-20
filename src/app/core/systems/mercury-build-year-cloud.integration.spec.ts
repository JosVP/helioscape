import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MercuryComponentDelivery } from '@app/core/models';
import { commissionVenusCloudProject } from './colonization/venus-cloud-project-commission';
import { advanceEarthSettlerTransits } from './colonization/earth-settler-transit';
import { tuning } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';
import { advanceMercuryMonths, queueMercuryMonths, drainMercuryMonths,
  seedCloudProject, setupMercuryYear } from './mercury-build-year.spec-fixtures';

afterEach(() => { TestBed.resetTestingModule(); vi.restoreAllMocks(); });

describe('Mercury real cloud completion chronology', () => {
  for (const coalesced of [false, true]) {
    it(`holds passengers on Earth until the components arrive (coalesced=${coalesced})`, () => {
      const { state, origin } = setupMercuryYear();
      seedCloudProject(state, origin);
      const parts = ['cloud_settlement_frame', 'cloud_settlement_life_support', 'cloud_settlement_power_cell'];
      state.hydrate({ ...state.serialise(), mercuryBuildQueue: parts.map((componentId, index) => ({
        id: `cloud-part-${index}`, componentId, targetPlanet: 'venus',
        paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
        projectId: 'city', projectKind: 'cloud_settlement', progressYears: 0, totalYears: 1,
      })) });
      const complete = vi.spyOn(state, 'completeVenusCloudSettlementComponent');
      TestBed.tick();
      expect(complete).not.toHaveBeenCalled();
      const allocation = state.colonization().earthSettlerPool.allocations[0];
      if (!allocation) throw new Error('Expected the cloud passenger reservation to stay on Earth');
      expect(state.launchSettlerTransport(allocation.id, state.gameYear(), 'fusion')).toBe(false);
      for (let index = 0; index < 4; index += 1) {
        if (coalesced) queueMercuryMonths(state, 12);
        else advanceMercuryMonths(state, 12);
      }
      if (coalesced) drainMercuryMonths();
      expect(complete.mock.calls).toEqual(parts.map((componentId, index) => [
        expect.objectContaining({ projectId: 'city', componentId }),
        { year: origin + index + 2, month: 0 },
      ]));
      expect(state.colonization().venus.cloudSettlementProjects['city']?.completedComponentIds)
        .toEqual(parts);
      expect(state.colonization().venus.settlements['city']).toBeUndefined();
      expect(state.colonization().earthSettlerPool.allocations).toHaveLength(1);
      expect(state.launchSettlerTransport(allocation.id, state.gameYear(), 'fusion')).toBe(true);
      const flight = state.colonization().venus.earthSettlerTransits[0];
      expect(flight?.arrivalYear).toBe(origin + 5);
      if (!flight) throw new Error('Expected the cloud passenger flight');
      expect(commissionVenusCloudProject(state.colonization().venus, 'city', flight.arrivalYear).created)
        .toBe(true);
      const beforeArrival = state.colonization();
      const late = advanceEarthSettlerTransits(beforeArrival.venus, beforeArrival.earthSettlerPool,
        flight.arrivalYear + 4, tuning, null);
      expect(late.state.settlements['city']?.foundedYear).toBe(flight.arrivalYear);
      expect(late.state.fundedSupportCohorts[0]?.arrivalYear).toBe(flight.arrivalYear);
      expect(late.arrivals[0]?.arrivalYear).toBe(flight.arrivalYear);
      expect(late.state.earthSettlerTransits).toHaveLength(0);
      for (let index = 0; index < 1; index += 1) {
        if (coalesced) queueMercuryMonths(state, 12);
        else advanceMercuryMonths(state, 12);
      }
      if (coalesced) drainMercuryMonths();
      expect(state.colonization().venus.lastSimulatedYear).toBe(origin + 5);
      expect(state.colonization().venus.earthSettlerTransits).toHaveLength(0);
      const city = state.colonization().venus.settlements['city'];
      expect(city?.foundedYear).toBe(origin + 5);
      expect(city?.progress.naturalGrowth).toBe(0);
      expect(city?.population).toBe(10_000);
      expect(state.planets()['venus']?.population).toBe(10_000);
      expect(state.colonization().venus.cloudSettlementProjects).toEqual({});
      expect(state.mercuryComponentDeliveries()).toEqual([]);
      expect(state.gameYear()).toBe(origin + 5);
      TestBed.tick();
      expect(complete).toHaveBeenCalledTimes(3);
      const saved = JSON.parse(JSON.stringify(state.serialise())) as ReturnType<typeof state.serialise>;
      state.reset();
      state.hydrate(saved);
      TestBed.tick();
      expect(state.serialise()).toEqual(saved);
      expect(complete).toHaveBeenCalledTimes(3);
    });
  }

  it('overdue baseline cloud parts stamp observed origin, not invented due history', () => {
    const { state, origin, processor } = setupMercuryYear();
    seedCloudProject(state, origin);
    const parts = ['cloud_settlement_frame', 'cloud_settlement_life_support', 'cloud_settlement_power_cell'];
    const deliveries: MercuryComponentDelivery[] = parts.map((componentId, index) => ({
      id: `overdue-${index}`, componentId, targetPlanet: 'venus', projectId: 'city',
      projectKind: 'cloud_settlement',
      launchedYear: origin - 10, launchedMonth: 0, arrivalYear: origin - 5 + index, arrivalMonth: 0,
    }));
    state.hydrate({ ...state.serialise(), mercuryComponentDeliveries: deliveries });
    const credit = vi.spyOn(state, 'updateMercuryResources');
    const process = vi.spyOn(processor, 'processYear');
    TestBed.tick();
    expect(state.colonization().venus.settlements['city']).toBeUndefined();
    expect(state.colonization().venus.cloudSettlementProjects['city']?.completedComponentIds)
      .toHaveLength(3);
    expect(state.colonization().earthSettlerPool.allocations).toHaveLength(1);
    expect(state.colonization().venus.earthSettlerTransits).toEqual([]);
    expect(process).not.toHaveBeenCalled();
    expect(credit).not.toHaveBeenCalled();
    expect(state.mercuryBuildQueue()[0]?.progressYears).toBe(0);
    expect(state.mercuryBuildings()[0]?.status).toBe('building');
    const allocation = state.colonization().earthSettlerPool.allocations[0];
    if (!allocation) throw new Error('Expected the cloud passenger reservation to stay on Earth');
    expect(state.launchSettlerTransport(allocation.id, state.gameYear(), 'fusion')).toBe(true);
    advanceMercuryMonths(state, 12);
    expect(state.colonization().venus.settlements['city']?.foundedYear).toBe(origin + 1);
    expect(state.colonization().venus.cloudSettlementProjects).toEqual({});
  });

  it('origin reconciliation precedes retained ticks without pulling future cloud arrivals forward', () => {
    const { state, origin } = setupMercuryYear();
    seedCloudProject(state, origin);
    state.hydrate({ ...state.serialise(), mercuryBuildQueue: [],
      mercuryComponentDeliveries: ['cloud_settlement_frame', 'cloud_settlement_life_support', 'cloud_settlement_power_cell']
        .map((componentId, index) => ({ id: `part-${index}`, componentId, targetPlanet: 'venus',
         projectId: 'city', projectKind: 'cloud_settlement', launchedYear: origin - 1, launchedMonth: 0,
         arrivalYear: origin + index, arrivalMonth: 0 })) });
    const complete = vi.spyOn(state, 'completeVenusCloudSettlementComponent');
    advanceMercuryMonths(state, 48);
    expect(complete.mock.calls.map(call => call[1].year)).toEqual([origin, origin + 1, origin + 2]);
    expect(state.colonization().venus.settlements['city']).toBeUndefined();
    const allocation = state.colonization().earthSettlerPool.allocations[0];
    if (!allocation) throw new Error('Expected the cloud passenger reservation to stay on Earth');
    expect(state.launchSettlerTransport(allocation.id, state.gameYear(), 'fusion')).toBe(true);
    advanceMercuryMonths(state, 12);
    expect(state.colonization().venus.settlements['city']?.foundedYear).toBe(origin + 5);
    expect(state.gameYear()).toBe(origin + 5);
  });
});