import { describe, expect, it } from 'vitest';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import type { ColonizationSharedData, ColonizationState } from '@app/core/models';
import { createColonizationPlanetTestState } from '@app/core/testing/colonization-state-test-fixtures';
import { prepareSettlerLaunchSchedule } from './colonization-settler-launch-schedule';
import { ORRERY_SHIPMENT_ORBIT_DEFINITIONS } from '../orrery-shipment-scheduling.config';
import {
  getEarthSettlerLaunchCountdownYears, getEarthSettlerTransitSchedule,
} from './earth-settler-transit-schedule';
import { advanceEarthSettlerTransits } from './earth-settler-transit';

const tuning = sharedJson as unknown as ColonizationSharedData;

describe('earth settler transit schedule', () => {
  it('does not dispatch allocations from the pure arrival schedule', () => {
    const state = createColonizationPlanetTestState('mars', {
      isUnlocked: true, lastSimulatedYear: 2033,
    });
    const pool: ColonizationState['earthSettlerPool'] = {
      availableSettlers: 0, allocations: [makeAllocation('mars', 60_000)],
      firstUnlockYear: 2033, lastGrantYear: 2033,
    };
    const result = getEarthSettlerTransitSchedule(state, pool, 2200, tuning, false);
    expect(result.departures).toEqual([]);
    expect(result.eventYears).toEqual([]);
    expect(pool.allocations[0].settlers).toBe(60_000);
  });

  it('counts down to the same window close used by dispatch', () => {
    const alignment = prepareSettlerLaunchSchedule({
      kind: 'analytical', routeId: 'settlers:earth:mars', destinationPlanetId: 'mars',
      orbits: ORRERY_SHIPMENT_ORBIT_DEFINITIONS, eventDefinition: 'alignment',
    });
    const close = prepareSettlerLaunchSchedule({
      kind: 'analytical', routeId: 'settlers:earth:mars', destinationPlanetId: 'mars',
      orbits: ORRERY_SHIPMENT_ORBIT_DEFINITIONS, eventDefinition: 'window_close',
    });
    expect(alignment.status).toBe('ready');
    expect(close.status).toBe('ready');
    if (alignment.status !== 'ready' || close.status !== 'ready') return;

    const currentYear = Math.floor(alignment.proposal.anchorYear);

    expect(getEarthSettlerLaunchCountdownYears('mars', currentYear))
      .toBe(Math.ceil(close.proposal.anchorYear - currentYear));
  });

  it('does not launch a numeric queue on fusion unlock during catch-up', () => {
    const state = createColonizationPlanetTestState('venus', {
      isUnlocked: true, lastSimulatedYear: 2033,
      earthSettlerTransits: [{ id: 'existing', allocationId: 'allocation-existing',
        target: { kind: 'ordinary_founding', planetId: 'venus', projectId: 'project',
          settlementId: 'city', settlementName: 'City', regionId: 'venus_clouds',
          environment: 'surface', primaryFocus: 'agriculture', investmentPresetId: 'basic' },
        settlers: 10, paidCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
        launchedYear: 2034, arrivalYear: 2035, propulsionMode: 'chemical' }],
    });
    const pool: ColonizationState['earthSettlerPool'] = {
      availableSettlers: 0, allocations: [makeAllocation('venus', 20)],
      firstUnlockYear: 2033, lastGrantYear: 2033,
    };

    const result = getEarthSettlerTransitSchedule(state, pool, 2040, tuning, true);

    expect(result.departures).toEqual([]);
    expect(result.eventYears).toContain(2035);
    expect(result.eventYears).not.toContain(2040);
  });

  it('rejects a caller-supplied departure without funded target authority', () => {
    const state = createColonizationPlanetTestState('mars', {
      isUnlocked: true, lastSimulatedYear: 2033,
    });
    const pool: ColonizationState['earthSettlerPool'] = {
      availableSettlers: 0, allocations: [makeAllocation('mars', 60_000)],
      firstUnlockYear: 2033, lastGrantYear: 2033,
    };
    const result = advanceEarthSettlerTransits(state, pool, 2040, tuning,
      { year: 2040, propulsionMode: 'chemical' });
    expect(result.state.earthSettlerTransits).toEqual([]);
    expect(result.pool).toBe(pool);
  });

  it('surfaces missing routes for unlocked destinations instead of silently stopping dispatch', () => {
    const state = createColonizationPlanetTestState('mars', { isUnlocked: true });
    const pool: ColonizationState['earthSettlerPool'] = {
      availableSettlers: 0, allocations: [makeAllocation('mars', 10)],
      firstUnlockYear: 2033, lastGrantYear: 2033,
    };
    const invalidTuning = { ...tuning, earthSettlerRoutes: [] };

    expect(() => getEarthSettlerTransitSchedule(state, pool, 2034, invalidTuning, false))
      .toThrow('Earth settler route unavailable for mars');
    expect(advanceEarthSettlerTransits(state, pool, 2033, invalidTuning, null).state).toBe(state);
  });
});

function makeAllocation(planetId: 'mars' | 'venus', settlers: number) {
  return { id: `allocation-${planetId}`,
    target: { kind: 'ordinary_founding' as const, planetId, projectId: 'project',
      settlementId: 'city', settlementName: 'City', regionId: `${planetId}_region`,
      environment: 'surface' as const, primaryFocus: 'agriculture' as const,
      investmentPresetId: 'basic' as const },
    settlers, reservedCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 }, createdYear: 2033 };
}
