import { describe, expect, it } from 'vitest';
import { addSimulationMonths, completedSimulationMonthDate, isSimulationDateDue } from './simulation-month-date';

describe('simulation month dates', () => {
  it('converts the completed twelfth month to the next year boundary', () => {
    expect(completedSimulationMonthDate(2033, 12)).toEqual({ year: 2034, month: 0 });
  });

  it('adds transit months from the actual launch month', () => {
    expect(addSimulationMonths({ year: 2033, month: 5 }, 12)).toEqual({ year: 2034, month: 5 });
  });

  it('uses the next month boundary for zero-duration deliveries', () => {
    expect(addSimulationMonths({ year: 2033, month: 11 }, 1)).toEqual({ year: 2034, month: 0 });
  });

  it('compares due dates by year and then month', () => {
    expect(isSimulationDateDue({ year: 2034, month: 4 }, { year: 2034, month: 5 })).toBe(true);
    expect(isSimulationDateDue({ year: 2034, month: 6 }, { year: 2034, month: 5 })).toBe(false);
  });
});
