import { describe, expect, it } from 'vitest';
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
});