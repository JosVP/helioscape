import { describe, expect, it } from 'vitest';
import type { PlanetEconomyQuery } from '@app/core/models/colonization-economy-query.model';
import type { RegionSizePlanetId } from '@app/core/models/colonization-region-size.model';
import { isPlanetEconomyQuery } from '@app/core/models/colonization-economy-query.validation';
import { getCoherentColonizationPreparation, getSelectedColonizationPreparation } from './colonization-preparation-guard';
import { preparation } from './colonization-preparation.spec-helpers';

function twoRows(planetId: RegionSizePlanetId = 'mars'): PlanetEconomyQuery {
  const economy = preparation().economy;
  if (!economy) throw new Error('Missing fixture economy');
  const row = economy.settlements[0];
  if (row.settlement.kind !== 'ordinary') throw new Error('Expected ordinary fixture');
  const first = { ...row, settlement: { ...row.settlement, planetId }, regionSize: { ...row.regionSize,
    read: { ...row.regionSize.read, planetId,
      groupId: planetId === 'mars' ? 'mars-surface-coastal' as const : 'venus-surface-coastal' as const } } };
  const second = { ...first, settlement: { ...first.settlement, id: 'second', regionId: 'second-region' },
    regionSize: { ...first.regionSize, read: { ...first.regionSize.read, regionId: 'second-region' } } };
  return { ...economy, planetId, settlements: [first, second] };
}

function checkBoth(economy: PlanetEconomyQuery, valid: boolean): void {
  expect(isPlanetEconomyQuery(economy)).toBe(true);
  const base = { ...preparation(), planetId: economy.planetId, detail: null, founding: null,
    firstRegionContext: null };
  for (const model of [{ ...base, economy }, { ...base, economy: null, milestone: {
    economy, isUnlocked: true, venusMirrorsOperational: false, venusSpin: 'spun' as const, terminators: [], achievement: null } }]) {
    const result = getCoherentColonizationPreparation(model, economy.planetId);
    if (valid) expect(result).toBe(model);
    else expect(result).toBeNull();
    const selected = getSelectedColonizationPreparation(model, 'unrelated');
    expect(getCoherentColonizationPreparation(selected, economy.planetId)).toBe(valid ? selected : null);
  }
}

describe('prepared geography coherence without local selection', () => {
  it('keeps coherent economics while rejecting mixed row maps with no detail', () => {
    const economy = twoRows();
    checkBoth(economy, true);
    const [first, second] = economy.settlements;
    checkBoth({ ...economy, settlements: [first, { ...second, regionSize: { ...second.regionSize,
      read: { ...second.regionSize.read, mapId: 'foreign-map' } } }] }, false);
  });

  it('rejects mixed sample/absent-real purpose even across independent groups', () => {
    const economy = twoRows('venus'), [first, second] = economy.settlements;
    const read = second.regionSize.read;
    checkBoth({ ...economy, settlements: [first, { ...second, regionSize: {
      purpose: 'real-map-unavailable', read: { status: 'unavailable', reason: 'absent-authority',
        mapId: read.mapId, planetId: read.planetId, regionId: read.regionId, groupId: 'venus-underwater' } } }] }, false);
  });

  it('rejects disagreeing medians within one complete normalization group', () => {
    const economy = twoRows(), [first, second] = economy.settlements;
    if (second.regionSize.read.status !== 'ready') throw new Error('Expected ready size');
    checkBoth({ ...economy, settlements: [first, { ...second, regionSize: { ...second.regionSize,
      read: { ...second.regionSize.read, medianSteradians: 2 } } }] }, false);
  });

  it('rejects a different-region detail median that disagrees with the same group', () => {
    const model = preparation(), detail = model.detail, economy = model.economy;
    if (!detail || detail.kind !== 'region' || !economy) throw new Error('Expected region/economy');
    const size = detail.regionScale.regionSize;
    if (size.read.status !== 'ready') throw new Error('Expected ready size');
    const mismatched = { ...detail, regionScale: { ...detail.regionScale,
      regionSize: { ...size, read: { ...size.read, medianSteradians: 2 } } } };
    for (const invalid of [{ ...model, detail: mismatched }, { ...model, detail: mismatched,
      economy: null, milestone: { economy, isUnlocked: true, venusMirrorsOperational: false, venusSpin: 'spun' as const, terminators: [], achievement: null } }]) {
      expect(getCoherentColonizationPreparation(invalid, 'mars')).toBeNull();
    }
  });

  it('permits independent Venus surface/coastal and underwater reference medians', () => {
    const economy = twoRows('venus'), [first, second] = economy.settlements;
    if (second.regionSize.read.status !== 'ready') throw new Error('Expected ready size');
    checkBoth({ ...economy, settlements: [first, { ...second, regionSize: { ...second.regionSize,
      read: { ...second.regionSize.read, groupId: 'venus-underwater', medianSteradians: 2 } } }] }, true);
  });
});