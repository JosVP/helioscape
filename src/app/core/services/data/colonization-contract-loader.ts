import type { ColonizationContractDefinitions } from '../../models/colonization-contract-definitions.model';
import type { PreparedResearchOutpostPlanetData } from '../../models/colonization-prepared-outpost.model';
import {
  isColonizationContractDefinitions, isColonizationEconomyDefinitions, isRequiredCivilizationProfiles,
} from '../../models/colonization-contract-definitions.validation';
import { isColonizationContractManifest } from '../../models/colonization-contract-manifest.validation';
import { isSettlementFocusDefinitions } from '../../models/colonization-focus.validation';
import { isPreparedAtmosphericSiteDefinitions } from '../../models/colonization-prepared-atmospheric-site.validation';
import { isColonyNaturalGrowthTuning } from '../../models/colonization-natural-growth.validation';
import { isPreparedTerminatorProject } from '../../models/colonization-prepared-terminator-project.validation';
import { isPreparedResearchOutpostPlanetData } from '../../models/colonization-prepared-outpost.validation';
import { freezeColonizationContracts } from './colonization-contract-freeze';

const manifestPath = '/data/colonization/contracts.json';

/** Required preparation data, never optional/fallback content and never an availability switch. */
export async function loadColonizationContracts(): Promise<ColonizationContractDefinitions> {
  const manifest = await fetchRequired(manifestPath, isColonizationContractManifest, 'contract manifest');
  const [economy, naturalGrowth, profiles, focuses, cloudSites, terminator,
    marsOutposts, venusOutposts, jupiterOutposts, saturnOutposts, uranusOutposts, neptuneOutposts,
    europaOutposts, enceladusOutposts] = await Promise.all([
    fetchRequired(manifest.economy, isColonizationEconomyDefinitions, 'economy/population/import definitions'),
    fetchRequired(manifest.naturalGrowth, isColonyNaturalGrowthTuning, 'natural-growth tuning'),
    fetchRequired(manifest.profiles, isRequiredCivilizationProfiles, 'required civilization profiles'),
    fetchRequired(manifest.focuses, isSettlementFocusDefinitions, 'settlement focus definitions'),
    fetchRequired(manifest.cloudSites, isPreparedAtmosphericSiteDefinitions, 'prepared atmospheric site definitions'),
    fetchRequired(manifest.terminator, isPreparedTerminatorProject, 'prepared Terminator project'),
    fetchRequired(manifest.outpostsMars, isPreparedResearchOutpostPlanetData, 'prepared Mars outposts'),
    fetchRequired(manifest.outpostsVenus, isPreparedResearchOutpostPlanetData, 'prepared Venus outposts'),
    fetchRequired(manifest.outpostsJupiter, isPreparedResearchOutpostPlanetData, 'prepared Jupiter outposts'),
    fetchRequired(manifest.outpostsSaturn, isPreparedResearchOutpostPlanetData, 'prepared Saturn outposts'),
    fetchRequired(manifest.outpostsUranus, isPreparedResearchOutpostPlanetData, 'prepared Uranus outposts'),
    fetchRequired(manifest.outpostsNeptune, isPreparedResearchOutpostPlanetData, 'prepared Neptune outposts'),
    fetchRequired(manifest.outpostsEuropa, isPreparedResearchOutpostPlanetData, 'prepared Europa outposts'),
    fetchRequired(manifest.outpostsEnceladus, isPreparedResearchOutpostPlanetData, 'prepared Enceladus outposts'),
  ]);
  const definitions = { ...economy, naturalGrowth, profiles, focuses, cloudSites, terminator,
    outpostSites: [marsOutposts, venusOutposts, jupiterOutposts, saturnOutposts, uranusOutposts,
      neptuneOutposts, europaOutposts, enceladusOutposts] satisfies readonly PreparedResearchOutpostPlanetData[] };
  if (!isColonizationContractDefinitions(definitions)) {
    throw new Error('DataService: invalid prepared colonization contract definitions');
  }
  return freezeColonizationContracts(definitions);
}

async function fetchRequired<T>(
  path: string, validate: (value: unknown) => value is T, description: string,
): Promise<T> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`DataService: HTTP ${response.status} fetching "${path}"`);
  let value: unknown;
  try {
    value = await response.json();
  } catch {
    throw new Error(`DataService: malformed JSON for ${description} in "${path}"`);
  }
  if (!validate(value)) throw new Error(`DataService: invalid ${description} in "${path}"`);
  return value;
}