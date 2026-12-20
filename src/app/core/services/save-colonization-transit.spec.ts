import { describe, expect, it } from 'vitest';
import { colonization } from './save-colonization-schema';
import { currentSaveFixture } from './save.spec-fixtures';

describe('persisted Earth transit validation', () => {
  const target = { kind: 'existing_settlement', planetId: 'mars', settlementId: 'mars-city' };
  const transit = { id: 'flight', allocationId: 'allocation-1', target, settlers: 10_000,
    paidCost: { commonOre: 2, rareMetals: 1, polarVolatiles: 0 }, launchedYear: 2040.25,
    arrivalYear: 2044.25, propulsionMode: 'chemical' };

  it('accepts a positive whole-person transit with fractional dates', () => {
    const state = currentSaveFixture().colonization;
    expect(colonization({ ...state, mars: { ...state.mars, earthSettlerTransits: [transit] } }))
      .toBe(true);
  });

  it.each([
    { settlers: 0 }, { settlers: -1 }, { settlers: 1.5 },
    { settlers: Number.MAX_SAFE_INTEGER + 1 }, { id: '' },
    { allocationId: '' }, { target: { ...target, owner: 'venus' } },
    { paidCost: { commonOre: -1, rareMetals: 0, polarVolatiles: 0 } },
    { launchedYear: -1 }, { arrivalYear: 2040.25 }, { arrivalYear: Number.POSITIVE_INFINITY },
  ])('rejects invalid transit facts %o', patch => {
    const state = currentSaveFixture().colonization;
    expect(colonization({ ...state, mars: { ...state.mars,
      earthSettlerTransits: [{ ...transit, ...patch }] } })).toBe(false);
  });

  it('rejects duplicate transit identities and invalid local settler balances', () => {
    const state = currentSaveFixture().colonization;
    expect(colonization({ ...state, mars: { ...state.mars,
      earthSettlerTransits: [transit, transit] } })).toBe(false);
    expect(colonization({ ...state, mars: { ...state.mars, availableSettlers: -1 } })).toBe(false);
  });

  it('requires unique funded allocation records and rejects numeric queue aliases', () => {
    const state = currentSaveFixture().colonization;
    const allocation = { id: 'allocation-1', target, settlers: 10_000,
      reservedCost: { commonOre: 2, rareMetals: 1, polarVolatiles: 0 }, createdYear: 2040 };
    const fundedState = { ...state, earthSettlerPool: { ...state.earthSettlerPool,
      availableSettlers: 20_000, allocations: [allocation],
      firstUnlockYear: 2033, lastGrantYear: 2033 } };
    expect(colonization(fundedState)).toBe(true);
    expect(colonization({ ...fundedState, earthSettlerPool: {
      ...fundedState.earthSettlerPool, allocations: [allocation, allocation],
    } })).toBe(false);
    expect(colonization({ ...state, earthSettlerPool: {
      ...state.earthSettlerPool, allocations: { mars: 0, venus: 0 },
    } })).toBe(false);
    expect(colonization({ ...state, mars: { ...state.mars, earthSettlerTransits: [transit] },
      venus: { ...state.venus, earthSettlerTransits: [transit] } })).toBe(false);
  });
});
