import { describe, expect, it } from 'vitest';
import {
  getHohmannTransferDurationYears,
  getTravelDurationYears,
  getVisualOrbitDistanceAu,
} from './orrery-shipment-physics';
import { ORRERY_SHIPMENT_ORBIT_DEFINITIONS } from '@app/features/orrery/orrery-scene.config';

describe('orrery shipment physics', () => {
  it('keeps travel duration continuous and proportional to distance', () => {
    const shortDistance = getVisualOrbitDistanceAu(ORRERY_SHIPMENT_ORBIT_DEFINITIONS, 'earth', 'mars');
    const longDistance = getVisualOrbitDistanceAu(ORRERY_SHIPMENT_ORBIT_DEFINITIONS, 'mercury', 'mars');
    expect(shortDistance).toBeCloseTo(0.52, 2);
    expect(longDistance).toBeGreaterThan(shortDistance);
    expect(getTravelDurationYears(longDistance, 'fusion')).toBeLessThanOrEqual(getTravelDurationYears(longDistance, 'mass_driver'));
    expect(getTravelDurationYears(longDistance, 'mass_driver')).toBeLessThanOrEqual(getTravelDurationYears(longDistance, 'chemical'));
    expect(getTravelDurationYears(longDistance, 'chemical'))
      .toBeGreaterThan(getTravelDurationYears(shortDistance, 'chemical'));
    expect(Number.isInteger(getTravelDurationYears(shortDistance, 'chemical'))).toBe(false);
  });

  it('gives the longer Earth-Mars Hohmann arc more time than Earth-Venus', () => {
    expect(getHohmannTransferDurationYears(ORRERY_SHIPMENT_ORBIT_DEFINITIONS, 'earth', 'mars'))
      .toBeGreaterThan(getHohmannTransferDurationYears(
        ORRERY_SHIPMENT_ORBIT_DEFINITIONS, 'earth', 'venus',
      ));
  });
});
