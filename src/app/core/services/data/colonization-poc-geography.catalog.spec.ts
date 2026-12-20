import { describe, expect, it } from 'vitest';
import marsMap from '../../../../../public/data/ai/colonization/poc-geography/mars.json';
import venusMap from '../../../../../public/data/ai/colonization/poc-geography/venus.json';
import { marsColonization, venusColonization } from '@app/core/testing/colonization-test-data';
import type { ColonizationPlanetDefinition } from '@app/core/models';
import { ColonizationPocGeographyCatalog } from './colonization-poc-geography.catalog';

const definitions = [
  marsColonization as unknown as ColonizationPlanetDefinition,
  venusColonization as unknown as ColonizationPlanetDefinition,
];

describe('colonization POC geography catalog', () => {
  it('loads one immutable provisional map per active planet', () => {
    const catalog = new ColonizationPocGeographyCatalog();
    expect(() => catalog.getMap('mars')).toThrow('not loaded');

    catalog.load([marsMap, venusMap], definitions);

    expect(catalog.getMap('mars').purpose).toBe('poc');
    expect(catalog.getMap('venus').purpose).toBe('poc');
    expect(Object.isFrozen(catalog.getMap('mars').boundaries)).toBe(true);
  });

  it('rejects incomplete or extra maps without replacing the loaded catalog', () => {
    const catalog = new ColonizationPocGeographyCatalog();
    catalog.load([marsMap, venusMap], definitions);

    expect(() => catalog.load([marsMap], definitions)).toThrow(
      'Expected one provisional map for venus');
    expect(() => catalog.load([marsMap, venusMap, { ...venusMap, planetId: 'earth' }],
      definitions)).toThrow(
      'Unexpected provisional colonization map');
    expect(catalog.getMap('mars').id).toBe(marsMap.id);
  });
});
