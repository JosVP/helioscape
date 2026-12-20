import { describe, expect, it } from 'vitest';
import { makeTerraformingState } from '../terraforming.service.spec-helpers';
import { getVenusSpinState, permitsVenusSurfaceFounding } from './colonization-venus-spin';

describe('physical Venus spin classification', () => {
  it('uses the completed impact, not mission selection or solar-day length', () => {
    expect(getVenusSpinState(true)).toBe('spun');
    expect(getVenusSpinState(false)).toBe('unspun');
  });

  describe('Venus surface founding prerequisite', () => {
    const pending = { ...makeTerraformingState(), actionDeliveries: [{
      actionId: 'venus_aa_daynight_mirrors', kind: 'option' as const, orderedYear: 2033, arrivalYear: 2040,
    }] };
    const operational = { ...pending, activeAlwaysAvailableIds: ['venus_aa_daynight_mirrors'] };

    it.each(['surface', 'coastal'] as const)('requires operational mirrors or impact for %s', environment => {
      expect(permitsVenusSurfaceFounding(environment, false, undefined)).toBe(false);
      expect(permitsVenusSurfaceFounding(environment, false, pending)).toBe(false);
      expect(permitsVenusSurfaceFounding(environment, false, operational)).toBe(true);
      expect(permitsVenusSurfaceFounding(environment, true, pending)).toBe(true);
    });

    it('does not impose the surface prerequisite on underwater founding', () => {
      expect(permitsVenusSurfaceFounding('underwater', false, pending)).toBe(true);
    });
  });

  it.each([undefined, null, 0, 1, 'true'])('keeps invalid impact fact %s unresolved', value => {
    expect(getVenusSpinState(value)).toBe('unresolved');
  });
});
