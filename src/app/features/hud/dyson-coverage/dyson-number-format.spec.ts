import { describe, expect, it } from 'vitest';
import { formatHumanNumber } from './dyson-number-format';

describe('formatHumanNumber', () => {
  it('uses readable named scales', () => {
    expect(formatHumanNumber(4e12)).toBe('4 trillion');
    expect(formatHumanNumber(4.5e12)).toBe('4.5 trillion');
    expect(formatHumanNumber(100_000_000)).toBe('100 million');
  });

  it('formats smaller values without scientific notation', () => {
    expect(formatHumanNumber(0)).toBe('0');
    expect(formatHumanNumber(12_345)).toBe('12,345');
  });
});
