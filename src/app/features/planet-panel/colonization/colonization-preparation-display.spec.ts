import { describe, expect, it } from 'vitest';
import { formatColonizationPercent, formatMilestoneCondition, formatMilestoneCurrent } from './colonization-preparation-display';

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
});