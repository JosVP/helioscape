import { describe, expect, it } from 'vitest';
import {
  advanceMercuryWorkMonth,
  getMercuryWorkMonthCounts,
  isMercuryWorkComplete,
} from './mercury-work-progress';

describe('Mercury monthly work progress', () => {
  it('keeps progress on whole-month boundaries', () => {
    let progress = 0;
    for (let month = 0; month < 5; month++) progress = advanceMercuryWorkMonth(progress, 1);
    expect(progress).toBe(5 / 12);
    expect(isMercuryWorkComplete(progress, 1)).toBe(false);
  });

  it('completes whole-year work at the twelfth month', () => {
    let progress = 0;
    for (let month = 0; month < 12; month++) progress = advanceMercuryWorkMonth(progress, 1);
    expect(progress).toBe(1);
    expect(isMercuryWorkComplete(progress, 1)).toBe(true);
  });

  it('completes a 24-work-year queue item in 16 years at 1.5x speed', () => {
    let progress = 0;
    for (let month = 0; month < 16 * 12; month += 1) {
      progress = advanceMercuryWorkMonth(progress, 24, 1.5);
    }
    expect(progress).toBe(24);
    expect(isMercuryWorkComplete(progress, 24)).toBe(true);
    expect(getMercuryWorkMonthCounts(0, 24, 1.5).remainingMonths).toBe(16 * 12);
  });

  it('estimates remaining calendar months from fractional work progress and current factory speed', () => {
    expect(getMercuryWorkMonthCounts(5 / 12, 1, 1.5).remainingMonths).toBe(5);
  });

  it('rounds fractional-year durations up to a whole month', () => {
    let progress = 0;
    for (let month = 0; month < 14; month++) progress = advanceMercuryWorkMonth(progress, 1.1);
    expect(progress).toBe(14 / 12);
    expect(isMercuryWorkComplete(progress, 1.1)).toBe(true);
    expect(getMercuryWorkMonthCounts(progress, 1.1))
      .toEqual({ completedMonths: 14, totalMonths: 14, remainingMonths: 0 });
  });

  it('does not complete zero-duration work until a month boundary', () => {
    const progress = advanceMercuryWorkMonth(0, 0);
    expect(progress).toBe(1 / 12);
    expect(isMercuryWorkComplete(progress, 0)).toBe(true);
  });
});
