import { describe, expect, it } from 'vitest';
import { isRegionSizeRead } from '../../models/colonization-region-size.validation';
import { ColonizationDataCatalog } from './colonization-data.catalog';
import { ColonizationRegionSizeCatalog } from './colonization-region-size.catalog';
import { assertDeepFrozen, expectedMissingSnapshot, sizeSnapshot, sizeTuning } from './colonization-region-size.catalog.spec-fixtures';

describe('prepared region size catalog', () => {
  it('throws before loading and never registers samples with the active catalog', () => {
    const catalog = new ColonizationRegionSizeCatalog();
    for (const read of [() => catalog.getSnapshot(), () => catalog.getTuning(),
      () => catalog.getGroup('mars-surface-coastal'), () => catalog.getRegionSize('mars', 'sample-a')]) {
      expect(read).toThrow('Prepared region size not loaded');
    }
    const active = new ColonizationDataCatalog();
    catalog.loadPrepared(sizeSnapshot(), sizeTuning);
    expect(active.getAllPlanets()).toEqual([]);
  });

  it('returns cached descriptive equal-area reads with purpose and coherent identities', () => {
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared(sizeSnapshot(), sizeTuning);
    const group = catalog.getGroup('mars-surface-coastal');
    expect(group?.purpose).toBe('sample');
    expect(group?.result.status).toBe('ready');
    for (const regionId of ['sample-a', 'sample-b', 'sample-c']) {
      const result = catalog.getRegionSize('mars', regionId);
      expect(result?.purpose).toBe('sample');
      expect(isRegionSizeRead(result?.read)).toBe(true);
      expect(result?.read).toMatchObject({ status: 'ready', mapId: 'sample-chain', regionId,
        planetId: 'mars', groupId: 'mars-surface-coastal', category: 'medium', multiplier: 1 });
      expect(catalog.getRegionSize('mars', regionId)).toBe(result);
    }
    expect(catalog.getGroup('mars-surface-coastal')).toBe(group);
    expect(catalog.getRegionSize('venus', 'sample-a')).toBeUndefined();
    expect(catalog.getRegionSize('mars', 'unknown')).toBeUndefined();
    expect(catalog.getGroup('venus-underwater')).toBeUndefined();
  });

  it('normalizes Venus surface/coastal and underwater separately from Mars', () => {
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared(sizeSnapshot('mars'), sizeTuning);
    catalog.loadPrepared(sizeSnapshot('venus'), sizeTuning);
    expect(catalog.getGroup('mars-surface-coastal')).toBeUndefined();
    expect(catalog.getRegionSize('mars', 'sample-a')).toBeUndefined();
    expect(catalog.getGroup('venus-surface-coastal')?.result).toMatchObject({ status: 'ready',
      group: { regionIds: ['sample-a', 'sample-b'] } });
    expect(catalog.getGroup('venus-underwater')?.result).toMatchObject({ status: 'ready',
      group: { regionIds: ['sample-c'] } });
    expect(catalog.getRegionSize('venus', 'sample-c')?.read).toMatchObject({ status: 'ready', category: 'medium' });
  });

  it('withholds every member of a group with missing expected geometry, never derives a subset median', () => {
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared(expectedMissingSnapshot(), sizeTuning);
    expect(catalog.getGroup('mars-surface-coastal')?.result)
      .toMatchObject({ status: 'unavailable', reason: 'missing-geometry' });
    for (const id of ['sample-a', 'sample-b', 'sample-c', 'sample-missing']) {
      expect(catalog.getRegionSize('mars', id)?.read)
        .toMatchObject({ status: 'unavailable', reason: 'missing-geometry' });
    }
  });

  it('represents absent real-map authority without accepting production maps or fabricated areas', () => {
    const catalog = new ColonizationRegionSizeCatalog();
    const { mapId, planetId, roster } = expectedMissingSnapshot();
    catalog.loadPrepared({ purpose: 'real-map-unavailable', mapId, planetId, roster }, sizeTuning);
    expect(catalog.getGroup('mars-surface-coastal')).toMatchObject({ purpose: 'real-map-unavailable',
      result: { status: 'unavailable', reason: 'absent-authority' } });
    expect(catalog.getRegionSize('mars', 'sample-a')).toMatchObject({ purpose: 'real-map-unavailable',
      read: { status: 'unavailable', reason: 'absent-authority' } });
    expect(catalog.getRegionSize('mars', 'sample-a')?.read).not.toHaveProperty('multiplier');
    expect(() => catalog.loadPrepared({ ...sizeSnapshot(), purpose: 'production' }, sizeTuning)).toThrow();
  });

  it('deep-freezes detached snapshots, tuning, group results and every region read', () => {
    const input = sizeSnapshot();
    const tuning = { ...sizeTuning };
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared(Object.freeze(input), Object.freeze(tuning));
    for (const value of [catalog.getSnapshot(), catalog.getTuning(), catalog.getGroup('mars-surface-coastal'),
      catalog.getRegionSize('mars', 'sample-a')]) assertDeepFrozen(value);
    expect(Object.isFrozen(input.roster)).toBe(false);
    expect(catalog.getSnapshot()).not.toBe(input);
    expect(Reflect.set(catalog.getRegionSize('mars', 'sample-a')?.read ?? {}, 'category', 'large')).toBe(false);
    expect(Reflect.set(catalog.getSnapshot().roster.groups[0].regionIds, '0', 'changed')).toBe(false);
    expect(catalog.getSnapshot()).not.toBeInstanceOf(Map);
  });

  it('replaces all map, membership and tuning facts together, with no old-key cache', () => {
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared(sizeSnapshot(), sizeTuning);
    const old = catalog.getRegionSize('mars', 'sample-a');
    catalog.loadPrepared(sizeSnapshot('mars', 'sample-replacement'),
      { ...sizeTuning, minimumMultiplier: 1.2, maximumMultiplier: 1.4 });
    expect(catalog.getRegionSize('mars', 'sample-a')).not.toBe(old);
    expect(catalog.getRegionSize('mars', 'sample-a')?.read)
      .toMatchObject({ mapId: 'sample-replacement', multiplier: 1.2 });
    expect(old?.read).toMatchObject({ mapId: 'sample-chain', multiplier: 1 });
    const snapshot = sizeSnapshot('venus', 'sample-replacement');
    const switched = { ...snapshot, roster: { ...snapshot.roster,
      groups: snapshot.roster.groups.map(group => ({ ...group, regionIds: group.id === 'venus-underwater'
        ? ['sample-b', 'sample-c'] : ['sample-a'] })),
      memberships: snapshot.roster.memberships.map(member => ({ ...member,
        groupId: member.regionId === 'sample-a' ? 'venus-surface-coastal' as const : 'venus-underwater' as const })) } };
    catalog.loadPrepared(switched, sizeTuning);
    expect(catalog.getRegionSize('mars', 'sample-a')).toBeUndefined();
    expect(catalog.getRegionSize('venus', 'sample-b')?.read).toMatchObject({ groupId: 'venus-underwater' });
  });

  it('current/forecast traits and external eligibility changes do not alter cached size facts', () => {
    const catalog = new ColonizationRegionSizeCatalog();
    const input = sizeSnapshot();
    catalog.loadPrepared(input, sizeTuning);
    const old = catalog.getGroup('mars-surface-coastal');
    const changed = { ...input, references: { planetIds: ['mars'], projections: [{ id: 'forecast', planetId: 'mars' }] },
      map: { ...input.map, regions: input.map.regions.map(region => ({ ...region, category: 'deep_water' as const,
        current: { habitabilityStars: 0, fertilityStars: 0, mineralsStars: 0, biome: 'synthetic-water' },
        projections: [{ projectionId: 'forecast', category: 'surface' as const,
          characteristics: { habitabilityStars: 5, fertilityStars: 5, mineralsStars: 3, biome: 'synthetic-green' } }] })) } };
    const eligibility = new Set<string>();
    eligibility.add('sample-a');
    expect(catalog.getGroup('mars-surface-coastal')).toBe(old);
    catalog.loadPrepared(changed, sizeTuning);
    expect(catalog.getGroup('mars-surface-coastal')).not.toBe(old);
    expect(catalog.getGroup('mars-surface-coastal')).toEqual(old);
    expect(catalog.getSnapshot().roster).toEqual(input.roster);
  });
});