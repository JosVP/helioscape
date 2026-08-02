import { describe, expect, it } from 'vitest';
import { buildPowerDisplay } from './power-display.utils';

describe('buildPowerDisplay', () => {
  it('keeps local infrastructure in gigawatts', () => {
    expect(buildPowerDisplay(5e9, 8e9)).toEqual({
      consumed: { value: 5, unit: 'GW' },
      generated: { value: 8, unit: 'GW' },
    });
  });

  it('scales Dyson output through zetta- and yottawatts', () => {
    expect(buildPowerDisplay(0, 1.1484e26).generated).toEqual({
      value: 114.84,
      unit: 'YW',
    });
  });
});
