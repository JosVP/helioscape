import { describe, expect, it } from 'vitest';
import marsMap from '../../../../../public/data/ai/colonization/mock-geography/mars.json';
import venusMap from '../../../../../public/data/ai/colonization/mock-geography/venus.json';
import marsPocMap from '../../../../../public/data/ai/colonization/poc-geography/mars.json';
import venusPocMap from '../../../../../public/data/ai/colonization/poc-geography/venus.json';
import marsNorthern from '../../../../../public/data/ai/colonization/mock-geography/mars/northern-plains.json';
import marsEastern from '../../../../../public/data/ai/colonization/mock-geography/mars/eastern-highlands.json';
import marsSouthern from '../../../../../public/data/ai/colonization/mock-geography/mars/southern-basins.json';
import marsWestern from '../../../../../public/data/ai/colonization/mock-geography/mars/western-highlands.json';
import marsOne from '../../../../../public/data/ai/colonization/mock-geography/mars/provisional-sectors-1.json';
import marsTwo from '../../../../../public/data/ai/colonization/mock-geography/mars/provisional-sectors-2.json';
import marsThree from '../../../../../public/data/ai/colonization/mock-geography/mars/provisional-sectors-3.json';
import venusHighlands from '../../../../../public/data/ai/colonization/mock-geography/venus/highlands.json';
import venusBasins from '../../../../../public/data/ai/colonization/mock-geography/venus/ocean-basins.json';
import economy from '../../../../../public/data/colonization/economy.json';
import terraforming from '../../../../../public/data/terraforming.json';
import type { ColonizationPlanetDefinition } from '@app/core/models';
import { parsePocGeographyMap } from '../../models/colonization-poc-geography.validation';
import { marsColonization, venusColonization } from '@app/core/testing/colonization-test-data';
import { deriveRegionSizeGroup } from '../../systems/colonization/colonization-region-normalization';
import { getSphericalRegionArea } from '../../systems/colonization/colonization-spherical-area';

const examples = [
  { map: { ...marsMap, regions: [...marsNorthern, ...marsEastern, ...marsSouthern, ...marsWestern,
    ...marsOne, ...marsTwo, ...marsThree] }, definition: marsColonization, phases: terraforming.planets.mars,
  files: ['northern-plains', 'eastern-highlands', 'southern-basins', 'western-highlands',
    'provisional-sectors-1', 'provisional-sectors-2', 'provisional-sectors-3'] },
  { map: { ...venusMap, regions: [...venusHighlands, ...venusBasins] },
    definition: venusColonization, phases: terraforming.planets.venus, files: ['highlands', 'ocean-basins'] },
];

describe('replaceable mock colonization geography', () => {
  it.each(examples)('has complete, connected boundaries and phase stars for $map.planetId',
    ({ map, definition, phases, files }) => {
      expect(map.purpose).toBe('mock');
      expect(map.notice).toContain('replace before release');
      expect(map.files).toEqual(files.map(name =>
        `/data/ai/colonization/mock-geography/${map.planetId}/${name}.json`));
      const graph = {
        id: map.id, planetId: map.planetId, purpose: 'poc', notice: map.notice,
        underwaterBiome: 'synthetic underwater habitat',
        oceanTraitAlternatives: map.planetId === 'mars'
          ? marsPocMap.oceanTraitAlternatives : venusPocMap.oceanTraitAlternatives,
        oceanHeightBands: map.planetId === 'mars' ? marsPocMap.oceanHeightBands : venusPocMap.oceanHeightBands,
        oceanGrowthPoints: map.planetId === 'mars' ? marsPocMap.oceanGrowthPoints : venusPocMap.oceanGrowthPoints,
        regions: map.regions.map(region => ({ id: region.id, planetId: map.planetId,
          neighborRegionIds: region.neighborRegionIds })),
        boundaries: map.regions.map(region => ({ id: region.id, regionId: region.id,
          interiorAnchor: region.interiorAnchor, geometry: region.geometry })),
      };
      expect(() => parsePocGeographyMap(graph,
        definition as unknown as ColonizationPlanetDefinition)).not.toThrow();

      const phaseIds = new Set([...(phases.openingDecision ? [phases.openingDecision] : []),
        ...phases.phases].map(phase => phase.id));
      for (const region of map.regions) {
        expect(region.name.trim(), region.id).not.toBe('');
        expect(region.projections.length, region.id).toBeGreaterThan(0);
        for (const phase of phases.phases) {
          expect(region.projections.some(projection => projection.phaseId === phase.id),
            `${region.id}: ${phase.id}`).toBe(true);
        }
        for (const projection of region.projections) {
          expect(phaseIds.has(projection.phaseId), region.id).toBe(true);
          for (const stars of [projection.mineralsStars, projection.fertilityStars,
            projection.habitabilityStars]) {
            expect(Number.isInteger(stars) && stars >= 0 && stars <= 5, region.id).toBe(true);
          }
        }
      }
    });

  it.each(examples)('can derive complete provisional size groups for $map.planetId', ({ map }) => {
    const groups = new Map<string, { regionId: string; steradians: number }[]>();
    let totalArea = 0;
    for (const region of map.regions) {
      const area = getSphericalRegionArea(region.geometry);
      expect(area.status, region.id).toBe('ready');
      if (area.status !== 'ready') throw new Error(`Invalid mock area: ${region.id}`);
      totalArea += area.steradians;
      const members = groups.get(region.normalizationGroupId) ?? [];
      members.push({ regionId: region.id, steradians: area.steradians });
      groups.set(region.normalizationGroupId, members);
    }
    expect(totalArea).toBeCloseTo(4 * Math.PI, 10);
    for (const [groupId, members] of groups) {
      const group = { id: groupId, mapId: map.id, planetId: map.planetId,
        regionIds: members.map(member => member.regionId) };
      const areas = members.map(member => ({ ...member, mapId: map.id,
        planetId: map.planetId, groupId }));
      const result = deriveRegionSizeGroup(group, areas, economy.population.regionSize);
      expect(result.status, groupId).toBe('ready');
    }
  });
});
