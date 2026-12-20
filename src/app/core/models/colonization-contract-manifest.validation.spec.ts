import { describe, expect, it } from 'vitest';
import manifestJson from '../../../../public/data/colonization/contracts.json';
import { isColonizationContractManifest, isColonizationContractPath } from './colonization-contract-manifest.validation';

describe('required colonization contract manifest', () => {
  it('accepts authored local paths, including split subdirectories', () => {
    expect(isColonizationContractManifest(manifestJson)).toBe(true);
    expect(isColonizationContractPath('/data/colonization/prepared/economy.json')).toBe(true);
    expect(manifestJson.cloudSites).toBe('/data/ai/colonization/cloud-sites.json');
    expect(manifestJson.outpostsMars).toBe('/data/ai/colonization/outposts/mars.json');
    expect(manifestJson.outpostsVenus).toBe('/data/ai/colonization/outposts/venus.json');
    expect(manifestJson.outpostsJupiter).toBe('/data/ai/colonization/outposts/jupiter.json');
    expect(manifestJson.outpostsSaturn).toBe('/data/ai/colonization/outposts/saturn.json');
    expect(manifestJson.outpostsUranus).toBe('/data/ai/colonization/outposts/uranus.json');
    expect(manifestJson.outpostsNeptune).toBe('/data/ai/colonization/outposts/neptune.json');
    expect(isColonizationContractManifest({
      ...manifestJson, cloudSites: '/data/ai/colonization/unapproved-sites.json',
    })).toBe(false);
  });

  it.each([
    { outpostsMars: '/data/colonization/outposts/mars.json' },
    { outpostsVenus: '/data/ai/colonization/outposts/other.json' },
    { outpostsJupiter: '/data/ai/colonization/outposts/mars.json' },
    { outpostsSaturn: '/data/ai/colonization/outposts/other.json' },
    { outpostsUranus: '/data/colonization/outposts/uranus.json' },
    { outpostsNeptune: '/data/ai/colonization/outposts/neptune-copy.json' },
  ])('accepts only each planet’s own POC outpost file: %j', patch => {
    expect(isColonizationContractManifest({ ...manifestJson, ...patch })).toBe(false);
  });

  it.each(Object.keys(manifestJson))('requires distinct safe %s path', key => {
    const missing: Record<string, unknown> = { ...manifestJson };
    delete missing[key];
    expect(isColonizationContractManifest(missing)).toBe(false);
    expect(isColonizationContractManifest({ ...manifestJson, [key]: undefined })).toBe(false);
    const other = Object.entries(manifestJson).find(([name]) => name !== key);
    expect(isColonizationContractManifest({ ...manifestJson, [key]: other?.[1] })).toBe(false);
    expect(isColonizationContractManifest({ ...manifestJson, [key]: '/data/colonization/../cloud-sites.json' })).toBe(false);
  });

  it.each([null, undefined, [], {}, { ...manifestJson, focuses: undefined },
    { ...manifestJson, profiles: manifestJson.economy }, { ...manifestJson, optional: true }])(
    'rejects missing, malformed, duplicate and extra entries: %j', value => {
      expect(isColonizationContractManifest(value)).toBe(false);
    });

  it.each(['', '  ', 'economy.json', '/data/economy.json', '//data/colonization/economy.json',
    'https://example.com/data/colonization/economy.json', '/data/colonization/../economy.json',
    '/data/colonization/%2e%2e/economy.json', '/data/colonization/economy.json?x=1',
    '/data/colonization/economy.json#fragment', '/data/colonization/economy.txt',
    '/data/colonization//economy.json', '/data/colonization\\economy.json',
    '/data/colonization/economy.json ', null, undefined, 5])('rejects unsafe path %j', path => {
    expect(isColonizationContractPath(path)).toBe(false);
    expect(isColonizationContractManifest({ ...manifestJson, economy: path })).toBe(false);
  });
});