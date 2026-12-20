const MONTHS_PER_YEAR = 12;

export interface MercuryWorkMonthCounts {
  readonly completedMonths: number;
  readonly totalMonths: number;
  readonly remainingMonths: number;
}

function totalWorkMonths(totalYears: number): number {
  if (!Number.isFinite(totalYears) || totalYears < 0) {
    throw new RangeError('Invalid Mercury work duration');
  }
  return Math.max(1, Math.ceil(totalYears * MONTHS_PER_YEAR));
}

export function getMercuryWorkMonthCounts(
  progressYears: number,
  totalYears: number,
  workRate = 1,
): MercuryWorkMonthCounts {
  if (!Number.isFinite(progressYears) || progressYears < 0) {
    throw new RangeError('Invalid Mercury work progress');
  }
  if (!Number.isFinite(workRate) || workRate <= 0) throw new RangeError('Invalid Mercury work rate');
  const totalMonths = totalWorkMonths(totalYears);
  const completedMonths = Math.min(totalMonths, progressYears * MONTHS_PER_YEAR);
  return { completedMonths, totalMonths,
    remainingMonths: Math.ceil((totalMonths - completedMonths) / workRate) };
}

export function advanceMercuryWorkMonth(
  progressYears: number,
  totalYears: number,
  workRate = 1,
): number {
  if (!Number.isFinite(progressYears) || progressYears < 0) {
    throw new RangeError('Invalid Mercury work progress');
  }
  if (!Number.isFinite(workRate) || workRate <= 0) throw new RangeError('Invalid Mercury work rate');
  const completedMonths = Math.min(totalWorkMonths(totalYears),
    progressYears * MONTHS_PER_YEAR + workRate);
  return completedMonths / MONTHS_PER_YEAR;
}

export function isMercuryWorkComplete(progressYears: number, totalYears: number): boolean {
  return progressYears * MONTHS_PER_YEAR >= totalWorkMonths(totalYears);
}
