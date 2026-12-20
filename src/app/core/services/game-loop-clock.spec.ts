import { describe, expect, it } from 'vitest';
import { accrueSimulationClock } from './game-loop-clock';

describe('accrueSimulationClock', () => {
  it('retains partial-month progress without losing pending work', () => {
    expect(accrueSimulationClock({ monthProgress: 0.25, pendingMonths: 2 }, 75, 100))
      .toEqual({ monthProgress: 0, pendingMonths: 3 });
  });

  it('carries every crossed month into the pending backlog', () => {
    expect(accrueSimulationClock({ monthProgress: 0.25, pendingMonths: 1 }, 375, 100))
      .toEqual({ monthProgress: 0, pendingMonths: 5 });
  });

  it('does not lose an exact boundary to floating-point division', () => {
    expect(accrueSimulationClock({ monthProgress: 0, pendingMonths: 0 }, 2000, 80 / 12))
      .toEqual({ monthProgress: 0, pendingMonths: 300 });
  });

  it('rejects invalid clock state and durations explicitly', () => {
    expect(() => accrueSimulationClock(
      { monthProgress: 1, pendingMonths: 0 }, 1, 100)).toThrow(RangeError);
    expect(() => accrueSimulationClock(
      { monthProgress: 0, pendingMonths: 0 }, 1, 0)).toThrow(RangeError);
  });
});
