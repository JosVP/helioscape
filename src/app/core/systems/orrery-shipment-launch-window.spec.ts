import { describe, expect, it } from 'vitest';
import {
  buildEarthLaunchWindowState,
  findMostRecentOpenLaunchYear,
} from './orrery-shipment-launch-window';
import { getHohmannTransferDurationYears, getVisualOrbitAngleRadians } from './orrery-shipment-physics';
import { ORRERY_SHIPMENT_ORBIT_DEFINITIONS } from '@app/features/orrery/orrery-scene.config';

describe('orrery shipment launch windows', () => {
  it('returns deterministic open state from game year and route', () => {
    const first = buildEarthLaunchWindowState(
      'cargo:earth:mars', 'mars', 2033, ORRERY_SHIPMENT_ORBIT_DEFINITIONS,
    );
    const second = buildEarthLaunchWindowState(
      'cargo:earth:mars', 'mars', 2033, ORRERY_SHIPMENT_ORBIT_DEFINITIONS,
    );
    expect(first).toEqual(second);
  });

  it.each(['mars', 'venus'] as const)('finds every fractional Hohmann intercept for %s', (planetId) => {
    const launchYear = findMostRecentOpenLaunchYear(
      `cargo:earth:${planetId}`, planetId, 2100, 100, ORRERY_SHIPMENT_ORBIT_DEFINITIONS,
    );
    expect(launchYear).not.toBeNull();
    const resolvedLaunchYear = launchYear ?? 0;
    const state = buildEarthLaunchWindowState(
      `cargo:earth:${planetId}`, planetId, resolvedLaunchYear, ORRERY_SHIPMENT_ORBIT_DEFINITIONS,
    );
    const transferYears = getHohmannTransferDurationYears(
      ORRERY_SHIPMENT_ORBIT_DEFINITIONS, 'earth', planetId,
    );
    const earthAtLaunch = getVisualOrbitAngleRadians(
      ORRERY_SHIPMENT_ORBIT_DEFINITIONS, 'earth', resolvedLaunchYear,
    );
    const destinationAtArrival = getVisualOrbitAngleRadians(
      ORRERY_SHIPMENT_ORBIT_DEFINITIONS, planetId, resolvedLaunchYear + transferYears,
    );

    expect(state.isOpen).toBe(true);
    expect(angularDistance(earthAtLaunch, destinationAtArrival)).toBeCloseTo(Math.PI, 1);
  });
});

function angularDistance(first: number, second: number): number {
  const fullTurn = Math.PI * 2;
  const delta = Math.abs(first - second) % fullTurn;
  return Math.min(delta, fullTurn - delta);
}
