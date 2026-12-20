import type { EarthSettlerPoolState } from '../../models/colonization-settler-pool.model';
import { grantAnnualEarthSettlers, grantInitialEarthSettlers } from './colonization-settler-pool';

const tuning = { startingGrant: 60_000, settlersPerYear: 3_000 };
const emptyPool: EarthSettlerPoolState = {
  availableSettlers: 0,
  allocations: [],
  firstUnlockYear: null,
  lastGrantYear: null,
};

describe('shared Earth settler pool', () => {
  it('grants the shared starting amount only at the first unlock', () => {
    const first = grantInitialEarthSettlers(emptyPool, 2040, tuning);

    expect(first).toMatchObject({
      availableSettlers: 60_000,
      firstUnlockYear: 2040,
      lastGrantYear: 2040,
    });
    expect(grantInitialEarthSettlers(first, 2045, tuning)).toBe(first);
  });

  it('adds one shared yearly grant per elapsed year after unlock', () => {
    const first = grantInitialEarthSettlers(emptyPool, 2040, tuning);

    expect(grantAnnualEarthSettlers(first, 2040, tuning)).toBe(first);
    expect(grantAnnualEarthSettlers(first, 2043, tuning)).toMatchObject({
      availableSettlers: 69_000,
      firstUnlockYear: 2040,
      lastGrantYear: 2043,
    });
  });
});
