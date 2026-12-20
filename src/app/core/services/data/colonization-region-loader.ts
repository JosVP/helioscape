import type { ColonizationPlanetDefinition } from '../../models/colonization.model';

interface RegionManifest {
  readonly files: readonly string[];
}

/** Assemble human-authored and explicitly AI-marked POC regions; catalog validation owns game rules. */
export async function loadColonizationPlanet(planetId: 'mars' | 'venus'):
Promise<ColonizationPlanetDefinition> {
  const basePath = `/data/colonization/${planetId}`;
  const manifestPath = `${basePath}-regions.json`;
  const [definition, manifest] = await Promise.all([
    fetchRequired(`${basePath}.json`), fetchRequired(manifestPath),
  ]);
  if (!isManifest(manifest, planetId)) {
    throw new Error(`DataService: invalid region manifest in "${manifestPath}"`);
  }
  if (!isRecord(definition) || definition['planetId'] !== planetId
    || !Array.isArray(definition['regions']) || definition['regions'].length !== 0) {
    throw new Error(`DataService: invalid split planet definition in "${basePath}.json"`);
  }
  const groups = await Promise.all(manifest.files.map(async path => {
    const value = await fetchRequired(path);
    if (!Array.isArray(value) || value.length === 0
      || !value.every(region => isRecord(region) && region['planetId'] === planetId)) {
      throw new Error(`DataService: invalid region group in "${path}"`);
    }
    return value as ColonizationPlanetDefinition['regions'];
  }));
  return { ...definition, regions: groups.flat() } as unknown as ColonizationPlanetDefinition;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isManifest(value: unknown, planetId: 'mars' | 'venus'): value is RegionManifest {
  if (!isRecord(value) || Object.keys(value).length !== 1
    || !Object.hasOwn(value, 'files') || !Array.isArray(value['files'])) return false;
  const files: unknown[] = value['files'];
  const authoredPrefix = `/data/colonization/${planetId}-regions/`;
  const aiPrefix = `/data/ai/colonization/${planetId}-regions/`;
  return files.length > 0 && files.every(path => typeof path === 'string'
    && isRegionPath(path, authoredPrefix, aiPrefix))
    && new Set(files).size === files.length;
}

function isRegionPath(path: string, authoredPrefix: string, aiPrefix: string): boolean {
  const fileName = path.startsWith(authoredPrefix) ? path.slice(authoredPrefix.length)
    : path.startsWith(aiPrefix) ? path.slice(aiPrefix.length) : '';
  return /^[a-z0-9]+(?:-[a-z0-9]+)*\.json$/.test(fileName);
}

async function fetchRequired(path: string): Promise<unknown> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`DataService: HTTP ${response.status} fetching "${path}"`);
  try {
    return await response.json();
  } catch {
    throw new Error(`DataService: malformed JSON in "${path}"`);
  }
}