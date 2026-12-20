import { describe, expect, it } from 'vitest';
import type { PreparedRegionScaleRead } from '@app/core/models/colonization-region-scale.model';
import type { RegionSizeCategory, RegionSizeUnavailableReason } from '@app/core/models/colonization-region-size.model';
import { populationRegionSize } from '@app/core/systems/colonization/colonization-population-test-fixtures';
import { getPreparedRegionScaleDisplay } from './colonization-region-scale-display';

function readyRead(category: RegionSizeCategory = 'medium'): PreparedRegionScaleRead {
  const size = populationRegionSize();
  if (size.read.status !== 'ready') throw new Error('Expected ready fixture');
  return { regionSize: { ...size, read: { ...size.read, category } },
    current: { status: 'ready', softCapacity: 2_100_000.9,
      factors: { kind: 'area_scaled', habitabilityStars: 3, perStarCapacity: 1_000_000, sizeMultiplier: 0.7 } },
    forecast: { status: 'ready', softCapacity: 3_500_000.9,
      factors: { kind: 'area_scaled', habitabilityStars: 5, perStarCapacity: 1_000_000, sizeMultiplier: 0.7 } } };
}

describe('prepared region scale display', () => {
  it.each(['small', 'medium', 'large'] as const)('capitalizes exact %s category', category => {
    expect(getPreparedRegionScaleDisplay(readyRead(category)).regionSizeLabel)
      .toBe(`Region size: ${category[0].toUpperCase()}${category.slice(1)}`);
  });
  it('floors current and projected residents independently with locale grouping', () => {
    const display = getPreparedRegionScaleDisplay(readyRead());
    expect(display.currentLabel).toBe(`Estimated settlement scale: approximately ${
      (2_100_000).toLocaleString()} residents`);
    expect(display.forecastLabel).toBe(`Projected estimated settlement scale: approximately ${
      (3_500_000).toLocaleString()} residents`);
    expect(display.authorityNotice).toBe('Preparation sample—not live founding authority.');
  });
  it('labels mock-map estimates as provisional, not production authority', () => {
    const read = readyRead();
    if (!read.regionSize) throw new Error('Expected mock region size');
    const display = getPreparedRegionScaleDisplay({
      ...read,
      regionSize: { ...read.regionSize, purpose: 'mock' },
    });
    expect(display.authorityNotice)
      .toBe('POC geography estimate—not production-authoritative; replace before release.');
  });
  it('shows fixed sealed capacity when region geography is unavailable', () => {
    const display = getPreparedRegionScaleDisplay({ regionSize: { purpose: 'real-map-unavailable',
      read: { status: 'unavailable', reason: 'absent-authority', mapId: 'population-test-map',
        planetId: 'mars', regionId: 'region', groupId: 'mars-surface-coastal' } },
    current: { status: 'ready', softCapacity: 250_000,
      factors: { kind: 'sealed_pioneer', capacity: 250_000 } },
    forecast: { status: 'ready', softCapacity: 250_000,
      factors: { kind: 'sealed_pioneer', capacity: 250_000 } } });
    expect(display.regionSizeLabel).toContain('authoritative region geography is absent');
    expect(display.currentLabel).toContain(`approximately ${(250_000).toLocaleString()} residents`);
    expect(display.forecastLabel).toContain(`approximately ${(250_000).toLocaleString()} residents`);
  });
  it('does not invent absent forecasts or absent geographic facts', () => {
    const display = getPreparedRegionScaleDisplay({ regionSize: null,
      current: { status: 'rejected', reason: 'invalid_input' }, forecast: null });
    expect(display.forecastLabel).toBeNull();
    expect(display.authorityNotice).toBeNull();
    expect(display.regionSizeLabel).toContain('invalid or missing');
    expect(display.regionSizeLabel).not.toContain('Medium');
    expect(display.currentLabel).not.toContain('approximately');
  });
  it.each([
    ['missing-geometry', 'region geometry is missing'],
    ['incomplete-group', 'the normalization group is incomplete'],
    ['absent-authority', 'authoritative region geography is absent'],
    ['invalid-geometry', 'region geometry is invalid'],
    ['invalid-area', 'region area is invalid'],
    ['unsupported-precision', 'region area precision is unsupported'],
    ['invalid-tuning', 'region-size tuning is invalid'],
  ] satisfies readonly (readonly [RegionSizeUnavailableReason, string])[])(
    'explains %s without fabricated size or capacity', (reason, copy) => {
      const size = populationRegionSize();
      const display = getPreparedRegionScaleDisplay({ ...readyRead(), regionSize: {
        purpose: 'real-map-unavailable', read: { ...size.read, status: 'unavailable', reason } },
      current: { status: 'approval_required', reason: 'region_size' }, forecast: null });
      expect(display.regionSizeLabel).toBe(`Region size unavailable: ${copy}.`);
      expect(display.currentLabel).toBe(`Estimated settlement scale unavailable: ${copy}.`);
      expect(display.authorityNotice).toBeNull();
    },
  );
  it('preserves category when population tuning or capacity precision gates estimates', () => {
    const display = getPreparedRegionScaleDisplay({ ...readyRead(),
      current: { status: 'approval_required', reason: 'population_tuning' },
      forecast: { status: 'rejected', reason: 'arithmetic_precision' } });
    expect(display.regionSizeLabel).toBe('Region size: Medium');
    expect(display.currentLabel).toContain('population tuning requires approval');
    expect(display.forecastLabel).toContain('capacity precision is unsupported');
  });
});