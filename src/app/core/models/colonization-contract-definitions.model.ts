import type { ColonizationContractConfig } from './colonization-contract-config.model';
import type { CivilizationProfiles } from './colonization-contract-config.model';
import type { ColonyEconomyTuning } from './colonization-economy-tuning.model';
import type { ColonizationImportConversionTuning } from './colonization-imports.model';
import type { DysonPanelFundingTuning } from './colonization-dyson-funding.model';
import type { ColonizationFoundingSupportTuning } from './colonization-support.model';
import type { SettlementFocusDefinition } from './colonization-focus.model';
import type { ColonyPopulationTuning } from './colonization-population-tuning.model';
import type { ColonyNaturalGrowthTuning } from './colonization-natural-growth.model';
import type { PreparedAtmosphericSiteDefinition } from './colonization-prepared-atmospheric-site.model';
import type { PreparedResearchOutpostPlanetData } from './colonization-prepared-outpost.model';

export interface ColonizationEconomyDefinitions {
  readonly economy: ColonyEconomyTuning;
  readonly population: ColonyPopulationTuning;
  readonly importConversions: ColonizationImportConversionTuning;
  readonly dysonFunding: DysonPanelFundingTuning;
  readonly foundingSupport: ColonizationFoundingSupportTuning;
}

/** Required prepared content. Not the active prototype shared tuning or a runtime policy. */
export interface ColonizationContractDefinitions extends ColonizationContractConfig {
  readonly economy: ColonyEconomyTuning;
  readonly population: ColonyPopulationTuning;
  readonly importConversions: ColonizationImportConversionTuning;
  readonly dysonFunding: DysonPanelFundingTuning;
  readonly foundingSupport: ColonizationFoundingSupportTuning;
  readonly naturalGrowth: ColonyNaturalGrowthTuning;
  readonly profiles: CivilizationProfiles;
  readonly focuses: readonly SettlementFocusDefinition[];
  readonly cloudSites: readonly PreparedAtmosphericSiteDefinition[];
  readonly outpostSites?: readonly PreparedResearchOutpostPlanetData[];
}