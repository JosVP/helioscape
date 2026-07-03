// @vitest-environment jsdom

import { describe, expect, it } from 'vitest';
import { computeValuePct, computeStabilityColor } from './progress-bar.component';

describe('computeValuePct', () => {
  it('clamps value above 1 to 100%', () => {
    expect(computeValuePct(1.5)).toBe(100);
  });

  it('clamps value below 0 to 0%', () => {
    expect(computeValuePct(-0.5)).toBe(0);
  });

  it('converts 0.5 to 50%', () => {
    expect(computeValuePct(0.5)).toBe(50);
  });

  it('converts 0 to 0%', () => {
    expect(computeValuePct(0)).toBe(0);
  });

  it('converts 1 to 100%', () => {
    expect(computeValuePct(1)).toBe(100);
  });
});

describe('computeStabilityColor', () => {
  it('returns color-bad below 0.33', () => {
    expect(computeStabilityColor(0.2)).toBe('var(--color-bad)');
  });

  it('returns color-warn between 0.33 and 0.66', () => {
    expect(computeStabilityColor(0.5)).toBe('var(--color-warn)');
  });

  it('returns color-good above 0.66', () => {
    expect(computeStabilityColor(0.9)).toBe('var(--color-good)');
  });

  it('returns color-bad at 0', () => {
    expect(computeStabilityColor(0)).toBe('var(--color-bad)');
  });

  it('returns color-good at 1', () => {
    expect(computeStabilityColor(1)).toBe('var(--color-good)');
  });
});


