import { describe, expect, it } from 'vitest';
import type { PreparedRegionSizeRead } from '../../models/colonization-region-size-catalog.model';
import { isSettlementProductionResult } from '../../models/colonization-production-result.validation';
import { getSettlementProduction } from './colonization-production';
import { activatedRecord, cloudRecord, cloudTraits, economyTuning, populationTuning, productionQuery,
  productionRegionSize, productionSettlement, secondaryRecord } from './colonization-production-consumption-test-fixtures';

const missingSize: PreparedRegionSizeRead = { purpose: 'real-map-unavailable', read: {
  status: 'unavailable', reason: 'absent-authority', mapId: 'production-test-map', planetId: 'mars',
  regionId: 'test-region', groupId: 'mars-surface-coastal' } };

describe('production uses shared ordinary area capacity', () => {
  it.each(['agriculture', 'mining', 'city'] as const)('size has no per-resident %s multiplier at equal tier', primaryFocus => {
    const settlement = { ...productionSettlement, population: 4_000_000, primaryFocus };
    const baseline = getSettlementProduction({ ...productionQuery, settlement });
    expect(baseline.status).toBe('ready');
    for (const multiplier of [0.7, 1, 1.5]) {
      expect(getSettlementProduction({ ...productionQuery, settlement, regionSize: productionRegionSize(multiplier) }))
        .toEqual(baseline);
    }
  });

  it('primary changes only through the total-population tier when size changes', () => {
    expect(getSettlementProduction({ ...productionQuery, regionSize: productionRegionSize(0.7) }))
      .toMatchObject({ status: 'ready', tier: 'developed', annualProduction: { food: 1_200_000 } });
    expect(getSettlementProduction({ ...productionQuery, regionSize: productionRegionSize(1.5) }))
      .toMatchObject({ status: 'ready', tier: 'established', annualProduction: { food: 960_000 } });
  });

  it.each([productionSettlement, activatedRecord, secondaryRecord])('missing size gates all ordinary allocation states', settlement => {
    const result = getSettlementProduction({ ...productionQuery, settlement, regionSize: missingSize });
    expect(result).toEqual({ status: 'approval_required', reason: 'region_size' });
    expect(isSettlementProductionResult(result)).toBe(true);
    expect(result).not.toHaveProperty('annualProduction');
  });

  it('foreign or malformed missing-size envelopes reject before an availability gate', () => {
    for (const regionSize of [{ ...missingSize, read: { ...missingSize.read, regionId: 'foreign' } },
      { ...missingSize, read: { ...missingSize.read, planetId: 'venus' } },
      { ...missingSize, read: { ...missingSize.read, reason: 'unknown' } }, null, undefined]) {
      expect(getSettlementProduction({ ...productionQuery, regionSize }))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
    expect(getSettlementProduction({ ...productionQuery, regionSize: missingSize, economyTuning: {} }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('zero Habitability keeps the C1 zero-star-size-policy gate, not a zero-fertility gate', () => {
    const query = { ...productionQuery, characteristics: { ...productionQuery.characteristics, habitabilityStars: 0 } };
    expect(getSettlementProduction(query)).toEqual({ status: 'approval_required', reason: 'zero_star_size_policy' });
    expect(getSettlementProduction({ ...query, regionSize: missingSize }))
      .toEqual({ status: 'approval_required', reason: 'region_size' });
  });

  it('cloud development never borrows ordinary area capacity', () => {
    const regionSize: PreparedRegionSizeRead = { ...missingSize,
      read: { ...missingSize.read, planetId: 'venus', groupId: 'venus-surface-coastal' } };
    expect(getSettlementProduction({ ...productionQuery, settlement: cloudRecord, characteristics: cloudTraits, regionSize }))
      .toEqual({ status: 'approval_required', reason: 'cloud_development' });
  });

  it('shared capacity precision loss propagates through the production result contract', () => {
    const result = getSettlementProduction({ ...productionQuery,
      regionSize: productionRegionSize(0.1), populationTuning: { ...populationTuning,
        softCapacityPerHabitabilityStar: Number.MIN_VALUE } });
    expect(result).toEqual({ status: 'rejected', reason: 'arithmetic_precision' });
    expect(isSettlementProductionResult(result)).toBe(true);
  });

  it('derives full potential even at zero assigned secondary residents; overflow cannot disappear', () => {
    expect(getSettlementProduction({ ...productionQuery, settlement: activatedRecord, economyTuning: {
      ...economyTuning, productionPerResidentYear: { food: 0, minerals: Number.MAX_VALUE, components: 0 } } }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
  });

  it('derived positive secondary potential and half-cap underflow propagate precision', () => {
    const tinyCapacity = { ...populationTuning, softCapacityPerHabitabilityStar: 1 / 3 };
    const tinyRates = { ...economyTuning, productionPerResidentYear: {
      food: 0, minerals: Number.MIN_VALUE, components: 0 },
      tierModifiers: { pioneer: 1, established: 1, developed: 1, highly_developed: 1 } };
    expect(getSettlementProduction({ ...productionQuery, settlement: activatedRecord,
      populationTuning: tinyCapacity, economyTuning: tinyRates }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_precision' });
  });
});