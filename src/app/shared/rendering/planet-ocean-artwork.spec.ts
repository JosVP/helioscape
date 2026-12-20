import { describe, expect, it } from 'vitest';
import planets from '../../../../public/data/planets.json';
import mars from '../../../../public/data/ai/colonization/poc-geography/mars.json';
import venus from '../../../../public/data/ai/colonization/poc-geography/venus.json';
import { geographicPositionToSphereUv } from '@app/features/orrery/orrery-region-mask-uv';
import { PLANET_SURFACE_FRAGMENT_SHADER } from './planet-surface-shaders';

interface FileReader { readFileSync(path: string, encoding: 'utf8'): string; }
interface Hash {
  update(value: string): Hash;
  digest(encoding: 'hex'): string;
}
interface Crypto { createHash(algorithm: string): Hash; }
const fileModule = 'node:fs';
const cryptoModule = 'node:crypto';
const { readFileSync } = await import(fileModule) as FileReader;
const { createHash } = await import(cryptoModule) as Crypto;
const hash = (value: string): string => createHash('sha256').update(value).digest('hex');

// These masks were sampled from real browser-rendered SVGs at every anchor and its
// eight adjacent pixels. Any artwork or anchor-coordinate change requires resampling.
const artwork = [
  { planet: 'mars', map: mars, anchors: 'a41e1354c6abee2c893ab1e156c8924b50fb4cbe871cb93dde5e9c8cc5ac685d',
    tiers: [
      [40, '7dfd966ec083d3ac17efcc4230c05e270ee2ccfc947bb556b7c235d2440051fa',
        '00000000000000000000000000000000000000001110000000'],
      [50, '2f05c15547bf4ef5b8ee93bf7fcc1edc70e52f42003a84ba51bb678f0eccf27d',
        '11111000110000000000000000000000000000001110000011'],
      [60, 'bef1dc6463697a037b41723657bc0b6b8b995740132821249a98dd271a93ab55',
        '11111111111111111111111110111111111111111111111111'],
      [70, 'c8127de6353875e09060a2da745c8f97390dd3d5e4781e8d830334e10b6630cc',
        '11111111111111111111111111111111111111111111111111'],
    ] as const },
  { planet: 'venus', map: venus, anchors: '5c7ba63413eae53df34bb0389587bfb4874961c7a48c20b9fa076dac94bdacc7',
    tiers: [
      [40, 'c1b19587e662d5943f4b3758c42fed36fdd88838cc901a425fade0ec36288a74', '10'],
      [50, '732fcf3718514ef9ce6cc80f243e705287c66fc1c11890443ae1a9d9fe08d4d2', '11'],
      [60, '3b00951a9ab5666d495c3a73b59f46c1dd7c7ccb233315a0d95ae1044bf847e9', '11'],
      [70, '131f460f2a3cec608047add3a4e854d5ef12410805f4a85e7d613491c5d644f7', '11'],
    ] as const },
] as const;

describe('browser-verified POC ocean artwork', () => {
  for (const entry of artwork) {
    it(`keeps ${entry.planet} anchors and every tier aligned with the verified pixels`, () => {
      const signature = entry.map.boundaries.map(boundary => [boundary.regionId, boundary.interiorAnchor]);
      expect(hash(JSON.stringify(signature))).toBe(entry.anchors);
      const planet = planets.find(item => item.id === entry.planet);
      if (!planet) throw new Error(`Missing ${entry.planet} catalog entry`);
      const layers: Record<string, string | undefined> = planet.visual.layerTextures;
      const bands: Record<string, number> = entry.map.oceanHeightBands;
      for (const [tier, digest, mask] of entry.tiers) {
        const path = layers[`ocean${tier}`];
        expect(path).toBe(`/assets/ai/svg/planets/textures/${entry.planet}-ocean-${tier}.svg`);
        if (!path) throw new Error(`Missing ${entry.planet} ocean ${tier} texture`);
        expect(hash(readFileSync(`public${path}`, 'utf8')), `${path}: resample in browser`).toBe(digest);
        expect(mask).toHaveLength(entry.map.boundaries.length);
        entry.map.boundaries.forEach((boundary, index) => {
          expect(mask[index], `${entry.planet}/${tier}/${boundary.regionId}`)
            .toBe(bands[boundary.regionId] <= tier / 10 ? '1' : '0');
        });
      }
    });
  }

  it('uses the same wrapped longitude and inverted SVG row as the verified sampling', () => {
    for (const entry of artwork) for (const boundary of entry.map.boundaries) {
      const [longitude, latitude] = boundary.interiorAnchor;
      const uv = geographicPositionToSphereUv(longitude, latitude);
      const imageX = ((0.25 + longitude / 360) % 1 + 1) % 1;
      expect(uv.u).toBeCloseTo(imageX, 12);
      expect(1 - uv.v).toBeCloseTo((90 - latitude) / 180, 12);
    }
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain('(511.0 + vUv.y * 512.0) / 2048.0');
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain('(fract(uv.x + 0.25) - 0.5)');
    expect(PLANET_SURFACE_FRAGMENT_SHADER).toContain('(uv.y - 0.5) * 3.14159265359');
  });
});
