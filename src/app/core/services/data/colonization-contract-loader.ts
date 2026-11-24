import type { ColonizationContractDefinitions } from '../../models/colonization-contract-definitions.model';
import {
  isColonizationContractDefinitions, isColonizationEconomyDefinitions, isRequiredCivilizationProfiles,
} from '../../models/colonization-contract-definitions.validation';
import { isColonizationContractManifest } from '../../models/colonization-contract-manifest.validation';
import { isSettlementFocusDefinitions } from '../../models/colonization-focus.validation';
import { isPreparedAtmosphericSiteDefinitions } from '../../models/colonization-prepared-atmospheric-site.validation';
import { freezeColonizationContracts } from './colonization-contract-freeze';

const manifestPath = '/data/colonization/contracts.json';

/** Required preparation data, never optional/fallback content and never an availability switch. */
export async function loadColonizationContracts(): Promise<ColonizationContractDefinitions> {
  const manifest = await fetchRequired(manifestPath, isColonizationContractManifest, 'contract manifest');
  const [economy, profiles, focuses, cloudSites] = await Promise.all([
    fetchRequired(manifest.economy, isColonizationEconomyDefinitions, 'economy/population definitions'),
    fetchRequired(manifest.profiles, isRequiredCivilizationProfiles, 'required civilization profiles'),
    fetchRequired(manifest.focuses, isSettlementFocusDefinitions, 'settlement focus definitions'),
    fetchRequired(manifest.cloudSites, isPreparedAtmosphericSiteDefinitions, 'prepared atmospheric site definitions'),
  ]);
  const definitions = { ...economy, profiles, focuses, cloudSites };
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