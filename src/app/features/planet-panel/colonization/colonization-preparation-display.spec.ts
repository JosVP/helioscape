import { describe, expect, it } from 'vitest';
import { formatColonizationPercent, formatMilestoneCondition, formatMilestoneCurrent } from './colonization-preparation-display';
import { getPreparedRegionScaleRead } from '@app/core/systems/colonization/colonization-region-scale-read';
import { getPreparedRegionScaleDisplay } from './colonization-region-scale-display';
import { preparedRegion } from './colonization-preparation.spec-helpers';

describe('honest colonization percentages', () => {
  it.each([[0, '0%'], [0.001, 'less than 1%'], [0.9999, 'less than 1%'], [99.999, '99%'],
    [100, '100%'], [192, '192%']])('formats %s as %s without implying completion', (value, expected) => {
    expect(formatColonizationPercent(Number(value))).toBe(expected);
  });
  it('labels individually unmet conditions instead of an opaque score', () => {
    expect(formatMilestoneCondition({ condition: { kind: 'production_coverage', resource: 'food', minimumRatio: 1 },
      status: 'unmet', current: 0.9 })).toBe('Food coverage: 100%');
    expect(formatMilestoneCondition({ condition: { kind: 'population', minimum: 10_000_000 },
      status: 'unmet', current: 100 })).toContain((10_000_000).toLocaleString());
    expect(formatMilestoneCondition({ condition: { kind: 'non_cloud_development', environment: 'underwater',
      minimumTier: 'developed', terminatorMinimumPopulation: 600_000 }, status: 'unmet', current: null }))
      .toBe(`underwater settlement: developed, or Terminator residents: ${(600_000).toLocaleString()}`);
  });
  it.each([[0.96, '96%'], [1.92, '192%'], [0.9999, '99%'], [0.001, 'less than 1%']])(
    'formats coverage %s as %s', (current, expected) => {
      expect(formatMilestoneCurrent({ condition: { kind: 'production_coverage', resource: 'food', minimumRatio: 1 },
        status: 'unmet', current: Number(current) })).toBe(expected);
    });
  it('formats whole residents/counts and readable booleans and tiers', () => {
    expect(formatMilestoneCurrent({ condition: { kind: 'population', minimum: 10_000_000 },
      status: 'unmet', current: 100_000 })).toBe((100_000).toLocaleString());
    expect(formatMilestoneCurrent({ condition: { kind: 'environment_diversity', environments: [], minimumDistinct: 2 },
      status: 'unmet', current: 1 })).toBe('1');
    expect(formatMilestoneCurrent({ condition: { kind: 'colonization_unlocked' }, status: 'met', current: true })).toBe('Yes');
    expect(formatMilestoneCurrent({ condition: { kind: 'colonization_unlocked' }, status: 'unmet', current: false })).toBe('No');
    expect(formatMilestoneCurrent({ condition: { kind: 'ordinary_development', environment: 'surface', minimumTier: 'highly_developed' },
      status: 'met', current: 'highly_developed' })).toBe('highly developed');
  });
  it('keeps descriptive size separate from whole-resident current and forecast capacity', () => {
    const detail = preparedRegion(0.7);
    const read = getPreparedRegionScaleRead({ planetId: 'mars', regionId: detail.id,
      regionScale: detail.regionScale, currentHabitabilityStars: 1, forecastHabitabilityStars: 4 });
    const display = getPreparedRegionScaleDisplay(read);
    expect(display.regionSizeLabel).toBe('Region size: Medium');
    expect(display.currentLabel).toBe(`Estimated settlement scale: approximately ${(525_000).toLocaleString()} residents`);
    expect(display.forecastLabel).toBe(`Projected estimated settlement scale: approximately ${(2_100_000).toLocaleString()} residents`);
    expect(display.authorityNotice).toContain('not live founding authority');
    expect(display.regionSizeLabel).not.toMatch(/star|0\.7/i);
  });
  it('floors informative fractional capacity without implying tier precision or completion', () => {
    const detail = preparedRegion(0.700001);
    const read = getPreparedRegionScaleRead({ planetId: 'mars', regionId: detail.id,
      regionScale: detail.regionScale, currentHabitabilityStars: 1, forecastHabitabilityStars: null });
    expect(read.current).toMatchObject({ status: 'ready', softCapacity: 525_000.75 });
    const display = getPreparedRegionScaleDisplay(read);
    expect(display.currentLabel).toContain((525_000).toLocaleString());
    expect(display.currentLabel).not.toContain((525_000.75).toLocaleString());
    expect(display.forecastLabel).toBeNull();
  });
  it('uses fixed sealed capacity without borrowing the forecast', () => {
    const detail = preparedRegion();
    const read = getPreparedRegionScaleRead({ planetId: 'mars', regionId: detail.id,
      regionScale: detail.regionScale, currentHabitabilityStars: 0, forecastHabitabilityStars: 4 });
    const display = getPreparedRegionScaleDisplay(read);
    expect(display.currentLabel).toContain(`approximately ${(250_000).toLocaleString()} residents`);
    expect(display.forecastLabel).toContain((3_000_000).toLocaleString());
    expect(display.regionSizeLabel).toBe('Region size: Medium');
  });
});