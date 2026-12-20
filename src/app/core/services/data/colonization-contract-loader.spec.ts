import { afterEach, describe, expect, it, vi } from 'vitest';
import manifestJson from '../../../../../public/data/colonization/contracts.json';
import economyJson from '../../../../../public/data/colonization/economy.json';
import naturalGrowthJson from '../../../../../public/data/colonization/natural-growth.json';
import profilesJson from '../../../../../public/data/colonization/profiles.json';
import focusesJson from '../../../../../public/data/colonization/settlement-focuses.json';
import cloudSitesJson from '../../../../../public/data/ai/colonization/cloud-sites.json';
import terminatorProjectJson from '../../../../../public/data/ai/colonization/terminator-project.json';
import marsOutpostsJson from '../../../../../public/data/ai/colonization/outposts/mars.json';
import venusOutpostsJson from '../../../../../public/data/ai/colonization/outposts/venus.json';
import jupiterOutpostsJson from '../../../../../public/data/ai/colonization/outposts/jupiter.json';
import saturnOutpostsJson from '../../../../../public/data/ai/colonization/outposts/saturn.json';
import uranusOutpostsJson from '../../../../../public/data/ai/colonization/outposts/uranus.json';
import neptuneOutpostsJson from '../../../../../public/data/ai/colonization/outposts/neptune.json';
import europaOutpostsJson from '../../../../../public/data/ai/colonization/outposts/europa.json';
import enceladusOutpostsJson from '../../../../../public/data/ai/colonization/outposts/enceladus.json';
import { loadColonizationContracts } from './colonization-contract-loader';

const manifestPath = '/data/colonization/contracts.json';
const authored: Record<string, unknown> = {
  [manifestPath]: manifestJson,
  [manifestJson.economy]: economyJson,
  [manifestJson.naturalGrowth]: naturalGrowthJson,
  [manifestJson.profiles]: profilesJson,
  [manifestJson.focuses]: focusesJson,
  [manifestJson.cloudSites]: cloudSitesJson,
  [manifestJson.terminator]: terminatorProjectJson,
  [manifestJson.outpostsMars]: marsOutpostsJson,
  [manifestJson.outpostsVenus]: venusOutpostsJson,
  [manifestJson.outpostsJupiter]: jupiterOutpostsJson,
  [manifestJson.outpostsSaturn]: saturnOutpostsJson,
  [manifestJson.outpostsUranus]: uranusOutpostsJson,
  [manifestJson.outpostsNeptune]: neptuneOutpostsJson,
  [manifestJson.outpostsEuropa]: europaOutpostsJson,
  [manifestJson.outpostsEnceladus]: enceladusOutpostsJson,
};

function mockRequiredFetch(overrides: Record<string, unknown> = {}): void {
  const bodies = { ...authored, ...overrides };
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const body = bodies[url];
    return body === undefined ? { ok: false, status: 404 } as Response
      : { ok: true, status: 200, json: async () => structuredClone(body) } as Response;
  }));
}

describe('required prepared colonization loader', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('loads the manifest and all authored files, returning deeply frozen contracts', async () => {
    mockRequiredFetch();
    const result = await loadColonizationContracts();
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(15);
    for (const path of Object.keys(authored)) expect(fetch).toHaveBeenCalledWith(path);
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.economy.productionPerResidentYear)).toBe(true);
    expect(Object.isFrozen(result.profiles.venus_unspun.conditions)).toBe(true);
    expect(Object.isFrozen(result.focuses[0].allowedOrdinaryEnvironments)).toBe(true);
    expect(result.economy).toEqual(economyJson.economy);
    expect(result.population).toEqual(economyJson.population);
    expect(result.importConversions).toEqual(economyJson.importConversions);
    expect(result.dysonFunding).toEqual(economyJson.dysonFunding);
    expect(result.naturalGrowth).toEqual(naturalGrowthJson);
    expect(Object.isFrozen(result.importConversions)).toBe(true);
    expect(Object.isFrozen(result.dysonFunding.replenishmentTargets)).toBe(true);
    expect(Object.isFrozen(result.naturalGrowth)).toBe(true);
    expect(result.cloudSites).toEqual(cloudSitesJson);
    expect(Object.isFrozen(result.cloudSites[0].position)).toBe(true);
    expect(Object.isFrozen(result.cloudSites[0].definition.allowedFocuses)).toBe(true);
    expect(result.terminator).toEqual(terminatorProjectJson);
    expect(result.terminator?.purpose).toBe('poc');
    expect(Object.isFrozen(result.terminator?.routeRegionIds)).toBe(true);
    expect(result.outpostSites).toEqual([marsOutpostsJson, venusOutpostsJson, jupiterOutpostsJson,
      saturnOutpostsJson, uranusOutpostsJson, neptuneOutpostsJson, europaOutpostsJson, enceladusOutpostsJson]);
    expect(Object.isFrozen(result.outpostSites?.[0]?.sites[0]?.findings)).toBe(true);
    expect(Object.isFrozen(result.outpostSites?.[2]?.cultureEvents?.[0]?.choices)).toBe(true);
    expect(result).not.toHaveProperty('defaultFocus');
    expect(result).not.toHaveProperty('outposts');
  });

  it.each(Object.keys(authored))('fails HTTP 404 for required %s', async path => {
    mockRequiredFetch({ [path]: undefined });
    await expect(loadColonizationContracts()).rejects.toThrow(`HTTP 404 fetching "${path}"`);
  });

  it.each(Object.keys(authored))('fails malformed required %s instead of defaulting', async path => {
    mockRequiredFetch({ [path]: {} });
    await expect(loadColonizationContracts()).rejects.toThrow(`in "${path}"`);
  });

  it('rejects an invalid manifest before fetching its malformed/remote paths', async () => {
    mockRequiredFetch({ [manifestPath]: { ...manifestJson, focuses: 'https://example.com/focuses.json' } });
    await expect(loadColonizationContracts()).rejects.toThrow('invalid contract manifest');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('reports invalid JSON with the required file path', async () => {
    mockRequiredFetch();
    const baseFetch = vi.mocked(fetch).getMockImplementation();
    if (!baseFetch) throw new Error('Missing test fetch');
    vi.mocked(fetch).mockImplementation((url, init) => url === manifestJson.economy
      ? Promise.resolve({ ok: true, status: 200, json: () => Promise.reject(new SyntaxError('Bad JSON')) } as Response)
      : baseFetch(url, init));
    await expect(loadColonizationContracts()).rejects.toThrow(
      `malformed JSON for economy/population/import definitions in "${manifestJson.economy}"`);
  });

  it('rejects missing mineral coverage and duplicate focus IDs', async () => {
    const profiles = structuredClone(profilesJson);
    profiles.venus_unspun.conditions.splice(2, 1);
    mockRequiredFetch({ [manifestJson.profiles]: profiles });
    await expect(loadColonizationContracts()).rejects.toThrow('invalid required civilization profiles');
    mockRequiredFetch({ [manifestJson.focuses]: [focusesJson[0], focusesJson[0], focusesJson[2]] });
    await expect(loadColonizationContracts()).rejects.toThrow('invalid settlement focus definitions');
  });

  it('rejects missing roster, duplicate sites, malformed cloud JSON and network failure without fallback', async () => {
    const { outpostsMars: _outpostsMars, ...missing } = manifestJson;
    mockRequiredFetch({ [manifestPath]: missing });
    await expect(loadColonizationContracts()).rejects.toThrow('invalid contract manifest');
    expect(fetch).toHaveBeenCalledTimes(1);
    mockRequiredFetch({ [manifestJson.cloudSites]: [cloudSitesJson[0], cloudSitesJson[0]] });
    await expect(loadColonizationContracts()).rejects.toThrow('invalid prepared atmospheric site definitions');
    mockRequiredFetch();
    const baseFetch = vi.mocked(fetch).getMockImplementation();
    if (!baseFetch) throw new Error('Missing test fetch');
    vi.mocked(fetch).mockImplementation((url, init) => url === manifestJson.cloudSites
      ? Promise.resolve({ ok: true, status: 200, json: () => Promise.reject(new SyntaxError('Bad cloud JSON')) } as Response)
      : baseFetch(url, init));
    await expect(loadColonizationContracts()).rejects.toThrow(
      `malformed JSON for prepared atmospheric site definitions in "${manifestJson.cloudSites}"`);
    vi.mocked(fetch).mockImplementation((url, init) => url === manifestJson.cloudSites
      ? Promise.reject(new Error('Cloud fetch failed')) : baseFetch(url, init));
    await expect(loadColonizationContracts()).rejects.toThrow('Cloud fetch failed');
  });
});