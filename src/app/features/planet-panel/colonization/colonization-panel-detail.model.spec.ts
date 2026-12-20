import { describe, expect, it } from 'vitest';
import { economyRow } from '@app/core/systems/colonization/colonization-economy-test-fixtures';
import { populationRegionSize } from '@app/core/systems/colonization/colonization-population-test-fixtures';
import type { PreparedSettlementDetail } from './colonization-preparation.model';
import { getColonizationPanelDetailRead } from './colonization-panel-detail.model';
import { preparedRegion } from './colonization-preparation.spec-helpers';

describe('panel detail authority discrimination', () => {
  it('keeps missing authority unavailable rather than inventing a site or settlement', () => {
    expect(getColonizationPanelDetailRead({ prepared: null, region: null, settlement: null, commitment: null, selectedTargetId: null }))
      .toMatchObject({ kind: 'unavailable' });
  });
  it('retains supplied region/site discriminants without a prototype identity mapping', () => {
    const prepared = Object.freeze(preparedRegion());
    const read = getColonizationPanelDetailRead({ prepared, region: null, settlement: null, commitment: null,
      selectedTargetId: prepared.id });
    expect(read).toBe(prepared);
    expect(read.kind).toBe('region');
    expect(Object.isFrozen(prepared)).toBe(true);
  });
  it('does not display supplied detail for another selected identity', () => {
    expect(getColonizationPanelDetailRead({ prepared: preparedRegion(), selectedTargetId: 'mars_arcadia',
      region: null, settlement: null, commitment: null }).kind).toBe('unavailable');
  });
  it('adapts the selected root-owned settlement as live v6 detail without a prepared dossier', () => {
    const settlement = economyRow('agriculture').settlement;
    const detail = getColonizationPanelDetailRead({ prepared: null, selectedTargetId: settlement.id,
      region: null, settlement, commitment: null });
    expect(detail).toEqual({ kind: 'live-settlement', settlement });
  });
  it.each([1, 1.5])('retains exact ordinary settlement scale %s and selects city, not region identity', multiplier => {
    const row = economyRow('agriculture');
    if (row.settlement.kind !== 'ordinary') throw new Error('Expected ordinary fixture');
    const regionSize = populationRegionSize(multiplier, row.settlement.planetId, row.settlement.regionId);
    const prepared: PreparedSettlementDetail = { kind: 'settlement', settlement: row.settlement,
      regionScale: { ...preparedRegion(multiplier).regionScale, regionSize },
      locationName: 'Prepared ordinary region', current: row.characteristics, forecast: null,
      production: { status: 'approval_required', reason: 'economy_tuning' },
      nextPopulationThreshold: null, growthPercent: null, secondaryRule: null };
    const query = { prepared, region: null, settlement: null, commitment: null };
    expect(getColonizationPanelDetailRead({ ...query, selectedTargetId: prepared.settlement.id })).toBe(prepared);
    expect(getColonizationPanelDetailRead({ ...query, selectedTargetId: row.settlement.regionId }).kind).toBe('unavailable');
    expect(getColonizationPanelDetailRead({ ...query, selectedTargetId: null }).kind).toBe('unavailable');
    expect(prepared.regionScale.regionSize).toBe(regionSize);
  });
  it('retains atmospheric site detail without importing ordinary size facts', () => {
    const { regionScale, ...facts } = preparedRegion();
    expect(regionScale).toBeDefined();
    const prepared = { ...facts, kind: 'site', environment: 'cloud', id: 'venus-site' } as const;
    expect(getColonizationPanelDetailRead({ prepared, selectedTargetId: prepared.id,
      region: null, settlement: null, commitment: null })).toBe(prepared);
    expect(prepared).not.toHaveProperty('regionScale');
  });
});