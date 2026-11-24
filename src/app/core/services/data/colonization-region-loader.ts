import type { ColonizationPlanetDefinition } from '../../models/colonization.model';

interface RegionManifest {
  readonly files: readonly string[];
}

/** Assemble authored regions only; normal catalog validation still owns game data rules. */
export async function loadColonizationPlanet(planetId: 'mars' | 'venus'):
Promise<ColonizationPlanetDefinition> {
  const basePath = `/data/colonization/${planetId}`;
  const manifestPath = `${basePath}-regions.json`;
  const [definition, manifest] = await Promise.all([
    fetchRequired(`${basePath}.json`), fetchRequired(manifestPath),
  ]);
  if (!isManifest(manifest, `${basePath}-regions/`)) {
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

function isManifest(value: unknown, prefix: string): value is RegionManifest {
  if (!isRecord(value) || Object.keys(value).length !== 1
    || !Object.hasOwn(value, 'files') || !Array.isArray(value['files'])) return false;
  const files: unknown[] = value['files'];
  return files.length > 0 && files.every(path => typeof path === 'string'
    && path.startsWith(prefix) && /^[a-z0-9]+(?:-[a-z0-9]+)*\.json$/.test(path.slice(prefix.length)))
    && new Set(files).size === files.length;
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