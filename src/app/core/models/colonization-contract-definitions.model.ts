import type { ColonizationContractConfig } from './colonization-contract-config.model';
import type { CivilizationProfiles } from './colonization-contract-config.model';
import type { ColonyEconomyTuning } from './colonization-economy-tuning.model';
import type { SettlementFocusDefinition } from './colonization-focus.model';
import type { ColonyPopulationTuning } from './colonization-population-tuning.model';
import type { PreparedAtmosphericSiteDefinition } from './colonization-prepared-atmospheric-site.model';

export interface ColonizationEconomyDefinitions {
  readonly economy: ColonyEconomyTuning;
  readonly population: ColonyPopulationTuning;
}

/** Required prepared content. Not the active prototype shared tuning or a runtime policy. */
export interface ColonizationContractDefinitions extends ColonizationContractConfig {
  readonly economy: ColonyEconomyTuning;
  readonly population: ColonyPopulationTuning;
  readonly profiles: CivilizationProfiles;
  readonly focuses: readonly SettlementFocusDefinition[];
  readonly cloudSites: readonly PreparedAtmosphericSiteDefinition[];
}