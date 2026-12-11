import { describe, expect, it } from 'vitest';
import { ColonizationRegionSizeCatalog } from './colonization-region-size.catalog';
import { sizeSnapshot, sizeTuning } from './colonization-region-size.catalog.spec-fixtures';

describe('prepared size load validation and atomic failure', () => {
  it.each([
    { name: 'missing wrapper', mutate: () => ({}) },
    { name: 'foreign wrapper identity', mutate: () => ({ ...sizeSnapshot(), mapId: 'foreign' }) },
    { name: 'foreign map identity', mutate: () => { const s = sizeSnapshot(); return { ...s, map: { ...s.map, id: 'foreign' } }; } },
    { name: 'missing member', mutate: () => { const s = sizeSnapshot(); return { ...s,
      roster: { ...s.roster, memberships: s.roster.memberships.slice(1) } }; } },
    { name: 'duplicate member', mutate: () => { const s = sizeSnapshot(); return { ...s,
      roster: { ...s.roster, memberships: [s.roster.memberships[0], ...s.roster.memberships.slice(0, 2)] } }; } },
    { name: 'unsupported group', mutate: () => { const s = sizeSnapshot(); return { ...s,
      roster: { ...s.roster, groups: [{ ...s.roster.groups[0], id: 'cloud-sites' }] } }; } },
    { name: 'foreign membership', mutate: () => { const s = sizeSnapshot(); return { ...s,
      roster: { ...s.roster, memberships: s.roster.memberships.map(member => ({ ...member, planetId: 'venus' })) } }; } },
    { name: 'missing boundary', mutate: () => { const s = sizeSnapshot(); return { ...s,
      map: { ...s.map, boundaries: s.map.boundaries.slice(1) } }; } },
    { name: 'duplicate boundary', mutate: () => { const s = sizeSnapshot(); return { ...s,
      map: { ...s.map, boundaries: [...s.map.boundaries, s.map.boundaries[0]] } }; } },
    { name: 'foreign boundary', mutate: () => { const s = sizeSnapshot(); return { ...s,
      map: { ...s.map, boundaries: s.map.boundaries.map(boundary => ({ ...boundary, regionId: 'foreign' })) } }; } },
    { name: 'invalid area geometry', mutate: () => { const s = sizeSnapshot(); return { ...s,
      map: { ...s.map, boundaries: [{ ...s.map.boundaries[0], geometry: { type: 'Polygon', coordinates: [] } },
        ...s.map.boundaries.slice(1)] } }; } },
    { name: 'real wrapper carrying sample geometry', mutate: () => ({ ...sizeSnapshot(), purpose: 'real-map-unavailable' }) },
    { name: 'production map', mutate: () => { const s = sizeSnapshot(); return { ...s, map: { ...s.map, purpose: 'production' } }; } },
  ])('rejects $name, preserving the complete old cache', ({ mutate }) => {
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared(sizeSnapshot(), sizeTuning);
    const snapshot = catalog.getSnapshot(), tuning = catalog.getTuning();
    const group = catalog.getGroup('mars-surface-coastal'), read = catalog.getRegionSize('mars', 'sample-a');
    const replacement = mutate();
    expect(() => catalog.loadPrepared(replacement, sizeTuning)).toThrow();
    expect(catalog.getSnapshot()).toBe(snapshot);
    expect(catalog.getTuning()).toBe(tuning);
    expect(catalog.getGroup('mars-surface-coastal')).toBe(group);
    expect(catalog.getRegionSize('mars', 'sample-a')).toBe(read);
    expect(Object.isFrozen(replacement)).toBe(false);
  });

  it.each([undefined, {}, { ...sizeTuning, relationship: 'linear' },
    { ...sizeTuning, minimumMultiplier: 0 }, { ...sizeTuning, maximumMultiplier: Number.POSITIVE_INFINITY },
    { ...sizeTuning, minimumMultiplier: 2 }])('rejects invalid tuning without fallback: %j', tuning => {
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared(sizeSnapshot(), sizeTuning);
    const old = catalog.getSnapshot();
    expect(() => catalog.loadPrepared(sizeSnapshot(), tuning)).toThrow('Invalid region size tuning');
    expect(catalog.getSnapshot()).toBe(old);
  });

  it('does not execute hostile wrapper accessors or accept hidden/sparse metadata', () => {
    const catalog = new ColonizationRegionSizeCatalog();
    let calls = 0;
    for (const key of ['purpose', 'roster', 'map', 'references']) {
      const hostile = { ...sizeSnapshot() };
      Object.defineProperty(hostile, key, { enumerable: true, get: () => { calls += 1; throw new Error('getter'); } });
      expect(() => catalog.loadPrepared(hostile, sizeTuning)).toThrow();
    }
    expect(calls).toBe(0);
    const hidden = sizeSnapshot();
    Object.defineProperty(hidden, 'roster', { enumerable: false, value: hidden.roster });
    expect(() => catalog.loadPrepared(hidden, sizeTuning)).toThrow();
    const sparse = sizeSnapshot();
    const memberships = [...sparse.roster.memberships];
    Reflect.deleteProperty(memberships, '0');
    expect(() => catalog.loadPrepared({ ...sparse, roster: { ...sparse.roster, memberships } }, sizeTuning)).toThrow();
  });

  it('rejects nested coverage accessors without executing them or replacing the old cache', () => {
    const catalog = new ColonizationRegionSizeCatalog();
    catalog.loadPrepared(sizeSnapshot(), sizeTuning);
    const old = catalog.getSnapshot();
    let calls = 0;
    for (const key of ['type', 'bounds']) {
      const input = sizeSnapshot();
      Object.defineProperty(input.map.coverage, key, { enumerable: true,
        get: () => { calls += 1; throw new Error('must not invoke'); } });
      expect(() => catalog.loadPrepared(input, sizeTuning)).toThrow();
      expect(catalog.getSnapshot()).toBe(old);
    }
    expect(calls).toBe(0);
  });
});