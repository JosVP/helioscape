import { describe, expect, it } from 'vitest';
import marsMap from '../../../../public/data/ai/colonization/poc-geography/mars.json';
import venusMap from '../../../../public/data/ai/colonization/poc-geography/venus.json';
import { marsColonization, venusColonization } from '../testing/colonization-test-data';
import type { ColonizationPlanetDefinition } from './colonization.model';
import { parsePocGeographyMap } from './colonization-poc-geography.validation';
import { buildOrreryRegionMask } from '@app/features/orrery/orrery-region-mask-builder';

const definitions = {
  mars: marsColonization as unknown as ColonizationPlanetDefinition,
  venus: venusColonization as unknown as ColonizationPlanetDefinition,
};

describe('provisional colonization geography', () => {
  it('validates Mars and Venus footprints and keeps every authored edge on a shared border', () => {
    for (const [source, definition] of [
      [marsMap, definitions.mars],
      [venusMap, definitions.venus],
    ] as const) {
      const map = parsePocGeographyMap(source, definition);
      expect(map.purpose).toBe('poc');
      const mask = buildOrreryRegionMask(map.id, map.boundaries.map(boundary => ({
        id: boundary.regionId, geometry: boundary.geometry,
      })), { width: 256, height: 128 });
      for (const boundary of map.boundaries) {
        expect(mask.resolveRegionAtPosition(boundary.interiorAnchor)).toBe(boundary.regionId);
      }
    }
  });

  it('rejects production-shaped maps and mismatched region rosters', () => {
    expect(() => parsePocGeographyMap({ ...marsMap, purpose: 'production' },
      definitions.mars)).toThrow('Invalid provisional colonization map identity');
    expect(() => parsePocGeographyMap({ ...marsMap,
      regions: marsMap.regions.slice(1) }, definitions.mars))
      .toThrow('Provisional map region IDs must match active colonization regions');
  });

  it('requires complete height bands and ten distinct, continuously covering growth points', () => {
    expect(() => parsePocGeographyMap({ ...venusMap, oceanHeightBands: {} }, definitions.venus))
      .toThrow('Every provisional region requires exactly one ocean height band');
    expect(() => parsePocGeographyMap({ ...venusMap,
      oceanHeightBands: { ...venusMap.oceanHeightBands, venus_ishtar_highlands: 5.5 } }, definitions.venus))
      .toThrow('Invalid provisional ocean height band');
    expect(() => parsePocGeographyMap({ ...venusMap,
      oceanGrowthPoints: venusMap.oceanGrowthPoints.slice(1) }, definitions.venus))
      .toThrow('Provisional oceans require ten growth points');
    expect(() => parsePocGeographyMap({ ...venusMap,
      oceanGrowthPoints: venusMap.oceanGrowthPoints.map(point => ({
        ...point, growthDegreesPerProgress: 1,
      })) }, definitions.venus))
      .toThrow('cover the globe continuously');
  });

  it('requires validated, explicitly provisional phase-specific ocean trait alternatives', () => {
    const traits = venusMap.oceanTraitAlternatives;
    expect(parsePocGeographyMap(venusMap, definitions.venus).oceanTraitAlternatives)
      .toEqual(traits);
    expect(() => parsePocGeographyMap({ ...venusMap, oceanTraitAlternatives: undefined }, definitions.venus))
      .toThrow('Invalid provisional ocean trait alternatives');
    expect(() => parsePocGeographyMap({ ...venusMap, oceanTraitAlternatives: {
      ...traits, purpose: 'production',
    } }, definitions.venus)).toThrow('Invalid provisional ocean trait alternatives');
    const entry = traits.overrides[0];
    expect(() => parsePocGeographyMap({ ...venusMap, oceanTraitAlternatives: {
      ...traits, overrides: [entry, entry],
    } }, definitions.venus)).toThrow('Duplicate provisional ocean trait alternative');
    expect(() => parsePocGeographyMap({ ...venusMap, oceanTraitAlternatives: {
      ...traits, overrides: [{ ...entry, phaseId: 'unknown' }],
    } }, definitions.venus)).toThrow('identify one region projection');
    expect(() => parsePocGeographyMap({ ...venusMap, oceanTraitAlternatives: {
      ...traits, overrides: [{ ...entry, pathVariant: 'europa_impact' }],
    } }, definitions.venus)).toThrow('identify one region projection');
    expect(() => parsePocGeographyMap({ ...venusMap, oceanTraitAlternatives: {
      ...traits, overrides: [{ ...entry, dry: { fertilityStars: 2, habitabilityStars: 5.5 } }],
    } }, definitions.venus)).toThrow('Invalid provisional ocean trait stars');
    expect(() => parsePocGeographyMap({ ...venusMap, oceanTraitAlternatives: {
      ...traits, overrides: [{ ...entry, submerged: { ...entry.submerged, other: 1 } }],
    } }, definitions.venus)).toThrow('Invalid provisional ocean trait stars');
    expect(() => parsePocGeographyMap({ ...venusMap, oceanTraitAlternatives: {
      ...traits, overrides: Array(1),
    } }, definitions.venus)).toThrow('Invalid provisional ocean trait override');
    expect(() => parsePocGeographyMap({ ...venusMap, oceanTraitAlternatives: {
      ...traits, overrides: [{ ...entry, requiredChoiceIds: Array(1) }],
    } }, definitions.venus)).toThrow('Invalid provisional ocean trait choices');
    expect(() => parsePocGeographyMap({ ...venusMap, oceanTraitAlternatives: {
      ...traits, overrides: [{ ...entry, requiredChoiceIds: ['missing-choice'] }],
    } }, definitions.venus)).toThrow('identify one region projection');
    expect(() => parsePocGeographyMap({ ...venusMap, oceanTraitAlternatives: {
      ...traits, overrides: [{ ...entry, regionId: 'missing-region' }],
    } }, definitions.venus)).toThrow('identify one region projection');
  });

  it('places multiple distinct Mars regions at the same latitude', () => {
    const map = parsePocGeographyMap(marsMap, definitions.mars);
    const mask = buildOrreryRegionMask(map.id, map.boundaries.map(boundary => ({
      id: boundary.regionId, geometry: boundary.geometry,
    })), { width: 256, height: 128 });
    const regions = [-150, -60, 10, 120].map(longitude =>
      mask.resolveRegionAtPosition([longitude, 0]));
    expect(regions.every(region => region !== null)).toBe(true);
    expect(new Set(regions).size).toBe(4);
  });

  it('covers Mars with 50 connected, pickable provisional regions', () => {
    const map = parsePocGeographyMap(marsMap, definitions.mars);
    const mask = buildOrreryRegionMask(map.id, map.boundaries.map(boundary => ({
      id: boundary.regionId, geometry: boundary.geometry,
    })), { width: 256, height: 128 });
    const data = mask.createTextureData().data;
    const slots = new Set<number>();
    for (let offset = 0; offset < data.length; offset += 4) {
      const slot = (data[offset] ?? 0) + (data[offset + 1] ?? 0) * 256;
      expect(slot).not.toBe(0);
      slots.add(slot);
    }
    expect(slots.size).toBe(50);
    const byId = new Map(map.regions.map(region => [region.id, region]));
    const connected = new Set<string>();
    const pending = [map.regions[0]?.id];
    while (pending.length > 0) {
      const id = pending.pop();
      if (!id || connected.has(id)) continue;
      connected.add(id);
      pending.push(...(byId.get(id)?.neighborRegionIds ?? []));
    }
    expect(connected.size).toBe(50);
  });

  it('rejects malformed or out-of-range anchors', () => {
    const boundaries = marsMap.boundaries.map((boundary, index) => index === 0
      ? { ...boundary, interiorAnchor: [181, 0] } : boundary);
    expect(() => parsePocGeographyMap({ ...marsMap, boundaries }, definitions.mars))
      .toThrow('Provisional boundary anchor is outside longitude/latitude bounds');
  });

  it('rejects recommendations for another map or an unsupported profile', () => {
    const recommendation = marsMap.recommendations[0];
    expect(() => parsePocGeographyMap({ ...marsMap, recommendations: [
      { ...recommendation, mapId: 'other' },
    ] }, definitions.mars)).toThrow('Invalid provisional recommendation identity');
    expect(() => parsePocGeographyMap({ ...marsMap, recommendations: [
      { ...recommendation, profileId: 'unknown' },
    ] }, definitions.mars)).toThrow('Invalid provisional recommendation identity');
  });
});
