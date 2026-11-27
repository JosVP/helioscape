import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MercuryComponentDelivery } from '@app/core/models';
import { seedCloudProject, setupMercuryYear } from './mercury-build-year.spec-fixtures';

afterEach(() => { TestBed.resetTestingModule(); vi.restoreAllMocks(); });

describe('Mercury real cloud completion chronology', () => {
  for (const coalesced of [false, true]) {
    it(`founds on third component arrival, not final flush year (coalesced=${coalesced})`, () => {
      const { state, origin } = setupMercuryYear();
      seedCloudProject(state, origin);
      const parts = ['cloud_settlement_frame', 'cloud_settlement_life_support', 'cloud_settlement_power_cell'];
      state.hydrate({ ...state.serialise(), mercuryBuildQueue: parts.map(componentId => ({
        componentId, targetPlanet: 'venus', projectId: 'city', progressYears: 0, totalYears: 1,
      })) });
      const complete = vi.spyOn(state, 'completeVenusCloudSettlementComponent');
      TestBed.tick();
      expect(complete).not.toHaveBeenCalled();
      for (let index = 0; index < 6; index += 1) {
        state.advanceYear();
        if (!coalesced) TestBed.tick();
      }
      if (coalesced) TestBed.tick();
      expect(complete.mock.calls).toEqual(parts.map((part, index) => ['city', part, origin + index + 2]));
      const city = state.colonization().venus.settlements['city'];
      expect(city?.foundedYear).toBe(origin + 4);
      expect(city?.growthAnchorYear).toBe(origin + 4);
      expect(city?.population).toBe(10_000);
      expect(state.planets()['venus']?.population).toBe(10_000);
      expect(state.colonization().venus.cloudSettlementProjects).toEqual({});
      expect(state.mercuryComponentDeliveries()).toEqual([]);
      expect(state.gameYear()).toBe(origin + 6);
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
      launchedYear: origin - 10, arrivalYear: origin - 5 + index,
    }));
    state.hydrate({ ...state.serialise(), mercuryComponentDeliveries: deliveries });
    const credit = vi.spyOn(state, 'updateMercuryResources');
    const process = vi.spyOn(processor, 'processYear');
    TestBed.tick();
    const city = state.colonization().venus.settlements['city'];
    expect(city?.foundedYear).toBe(origin);
    expect(city?.growthAnchorYear).toBe(origin);
    expect(process).not.toHaveBeenCalled();
    expect(credit).not.toHaveBeenCalled();
    expect(state.mercuryBuildQueue()[0]?.progressYears).toBe(0);
    expect(state.mercuryBuildings()[0]?.status).toBe('building');
  });

  it('origin reconciliation precedes retained ticks without pulling future cloud arrivals forward', () => {
    const { state, origin } = setupMercuryYear();
    seedCloudProject(state, origin);
    state.hydrate({ ...state.serialise(), mercuryBuildQueue: [],
      mercuryComponentDeliveries: ['cloud_settlement_frame', 'cloud_settlement_life_support', 'cloud_settlement_power_cell']
        .map((componentId, index) => ({ id: `part-${index}`, componentId, targetPlanet: 'venus',
          projectId: 'city', launchedYear: origin - 1, arrivalYear: origin + index })) });
    const complete = vi.spyOn(state, 'completeVenusCloudSettlementComponent');
    for (let index = 0; index < 4; index += 1) state.advanceYear();
    TestBed.tick();
    expect(complete.mock.calls.map(call => call[2])).toEqual([origin, origin + 1, origin + 2]);
    expect(state.colonization().venus.settlements['city']?.foundedYear).toBe(origin + 2);
    expect(state.gameYear()).toBe(origin + 4);
  });
});