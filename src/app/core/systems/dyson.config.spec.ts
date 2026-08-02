import { describe, expect, it } from 'vitest';
import {
  DYSON_ENERGY_PER_PANEL,
  TOTAL_PANELS_FOR_FULL_COVERAGE,
} from './dyson.config';

describe('Dyson physical model', () => {
  it('requires about 42.14 quadrillion square-kilometre panels at Mercury orbit', () => {
    expect(TOTAL_PANELS_FOR_FULL_COVERAGE).toBeGreaterThan(4.214e16);
    expect(TOTAL_PANELS_FOR_FULL_COVERAGE).toBeLessThan(4.215e16);
  });

  it('generates about 2.73 GW per basic 30%-efficient panel', () => {
    expect(DYSON_ENERGY_PER_PANEL.basic).toBeCloseTo(2.725e9, -6);
  });
});
