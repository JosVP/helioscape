import type { EarthSettlerPoolState, EarthSettlerPoolTuning } from '../../models/colonization-settler-pool.model';

export function grantInitialEarthSettlers(pool: EarthSettlerPoolState,
  year: number, tuning: EarthSettlerPoolTuning): EarthSettlerPoolState {
  if (pool.firstUnlockYear !== null) return pool;
  const availableSettlers = pool.availableSettlers + tuning.startingGrant;
  assertSafeSettlerCount(availableSettlers);
  return { ...pool, availableSettlers, firstUnlockYear: year, lastGrantYear: year };
}

export function grantAnnualEarthSettlers(pool: EarthSettlerPoolState,
  year: number, tuning: EarthSettlerPoolTuning): EarthSettlerPoolState {
  if (pool.firstUnlockYear === null || pool.lastGrantYear === null || year <= pool.lastGrantYear) {
    return pool;
  }
  const yearsDue = year - pool.lastGrantYear;
  const amountDue = yearsDue * tuning.settlersPerYear;
  const availableSettlers = pool.availableSettlers + amountDue;
  assertSafeSettlerCount(amountDue);
  assertSafeSettlerCount(availableSettlers);
  return { ...pool, availableSettlers, lastGrantYear: year };
}

export function grantDebugEarthSettlers(pool: EarthSettlerPoolState,
  amount: number): EarthSettlerPoolState {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new RangeError('Debug Earth settler grant must be a positive whole-person amount');
  }
  const availableSettlers = pool.availableSettlers + amount;
  assertSafeSettlerCount(availableSettlers);
  return { ...pool, availableSettlers };
}

function assertSafeSettlerCount(value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError('Earth settler pool exceeds safe whole-person accounting');
  }
}
