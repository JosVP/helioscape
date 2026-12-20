export interface SimulationMonthDate {
  readonly year: number;
  /** Zero-based month within the year. */
  readonly month: number;
}

export function completedSimulationMonthDate(
  year: number,
  completedMonth: number,
): SimulationMonthDate {
  if (!Number.isSafeInteger(year) || !Number.isInteger(completedMonth) ||
      completedMonth < 1 || completedMonth > 12) {
    throw new RangeError('Invalid completed simulation month');
  }
  return completedMonth === 12
    ? { year: year + 1, month: 0 }
    : { year, month: completedMonth };
}

export function addSimulationMonths(
  date: SimulationMonthDate,
  durationMonths: number,
): SimulationMonthDate {
  if (!Number.isSafeInteger(date.year) || !Number.isInteger(date.month) ||
      date.month < 0 || date.month >= 12 ||
      !Number.isSafeInteger(durationMonths) || durationMonths < 0) {
    throw new RangeError('Invalid simulation month date');
  }
  const absoluteMonth = date.year * 12 + date.month + durationMonths;
  if (!Number.isSafeInteger(absoluteMonth)) throw new RangeError('Simulation month date exceeds safe range');
  const year = Math.floor(absoluteMonth / 12);
  return { year, month: absoluteMonth - year * 12 };
}

export function isSimulationDateDue(due: SimulationMonthDate, current: SimulationMonthDate): boolean {
  return due.year < current.year || (due.year === current.year && due.month <= current.month);
}
