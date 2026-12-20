import type { ColonizationPlanetDefinition } from '../../models/colonization.model';
import type { MockGeographyMap } from '../../models/colonization-mock-geography.model';
import { isMockGeographyManifest, parseMockGeographyMap } from '../../models/colonization-mock-geography.validation';
import type { TerraformingData } from '../../models/terraforming.model';

export async function loadColonizationMockGeography(planetId: 'mars' | 'venus',
  definitionPromise: Promise<ColonizationPlanetDefinition>,
  terraformingPromise: Promise<TerraformingData>): Promise<MockGeographyMap> {
  const manifestPath = `/data/ai/colonization/mock-geography/${planetId}.json`;
  const manifest = await fetchRequired(manifestPath);
  if (!isMockGeographyManifest(manifest, planetId)) {
    throw new Error(`DataService: invalid mock geography manifest in "${manifestPath}"`);
  }
  const [definition, terraforming, groups] = await Promise.all([
    definitionPromise,
    terraformingPromise,
    Promise.all(manifest.files.map(fetchRequired)),
  ]);
  return parseMockGeographyMap(manifest, groups, definition, terraforming.planets[planetId]);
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
