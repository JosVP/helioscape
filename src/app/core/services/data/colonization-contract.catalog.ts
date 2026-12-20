import type { ColonizationContractDefinitions } from '../../models/colonization-contract-definitions.model';
import type { ColonyEconomyTuning } from '../../models/colonization-economy-tuning.model';
import type { SettlementFocusDefinition } from '../../models/colonization-focus.model';
import type { CivilizationProfileDefinition, CivilizationProfileId } from '../../models/colonization-milestone.model';
import type { ColonyPopulationTuning } from '../../models/colonization-population-tuning.model';
import type { ColonyNaturalGrowthTuning } from '../../models/colonization-natural-growth.model';
import type { ColonizationImportConversionTuning } from '../../models/colonization-imports.model';
import type { DysonPanelFundingTuning } from '../../models/colonization-dyson-funding.model';
import type { ColonizationFoundingSupportTuning } from '../../models/colonization-support.model';
import type { SettlementFocus } from '../../models/colonization-settlement.model';
import type { PreparedAtmosphericSiteDefinition } from '../../models/colonization-prepared-atmospheric-site.model';
import type { PreparedTerminatorProject } from '../../models/colonization-prepared-terminator-project.model';
import type { PreparedResearchOutpostPlanetData } from '../../models/colonization-prepared-outpost.model';
import { isColonizationContractDefinitions } from '../../models/colonization-contract-definitions.validation';
import { freezeColonizationContracts } from './colonization-contract-freeze';

/** Prepared data only, composed beside the unchanged active prototype catalog. */
export class ColonizationContractCatalog {
  private definitions: ColonizationContractDefinitions | null = null;

  loadContracts(value: unknown): void {
    if (!isColonizationContractDefinitions(value)) {
      throw new Error('DataService: invalid prepared colonization contract definitions');
    }
    this.definitions = freezeColonizationContracts(value);
  }

  getDefinitions(): ColonizationContractDefinitions {
    if (!this.definitions) throw new Error('DataService: colonization contracts not loaded');
    return this.definitions;
  }

  getTerminatorProject(): PreparedTerminatorProject | undefined {
    return this.definitions?.terminator;
  }
  getPreparedOutpostSites(): readonly PreparedResearchOutpostPlanetData[] {
    return this.definitions?.outpostSites ?? [];
  }

  getEconomyTuning(): ColonyEconomyTuning { return this.getDefinitions().economy; }
  getPopulationTuning(): ColonyPopulationTuning { return this.getDefinitions().population; }
  getNaturalGrowthTuning(): ColonyNaturalGrowthTuning { return this.getDefinitions().naturalGrowth; }
  getImportConversionTuning(): ColonizationImportConversionTuning {
    return this.getDefinitions().importConversions;
  }
  getDysonPanelFundingTuning(): DysonPanelFundingTuning {
    return this.getDefinitions().dysonFunding;
  }
  getFoundingSupportTuning(): ColonizationFoundingSupportTuning {
    return this.getDefinitions().foundingSupport;
  }
  getCivilizationProfile(id: CivilizationProfileId): CivilizationProfileDefinition {
    const profile = this.getDefinitions().profiles[id];
    if (!profile) throw new Error(`DataService: no colonization civilization profile for "${id}"`);
    return profile;
  }
  getSettlementFocuses(): readonly SettlementFocusDefinition[] { return this.getDefinitions().focuses; }
  getCloudSites(): readonly PreparedAtmosphericSiteDefinition[] { return this.getDefinitions().cloudSites; }
  getCloudSite(id: string): PreparedAtmosphericSiteDefinition {
    const site = this.getCloudSites().find(item => item.definition.id === id);
    if (!site) throw new Error(`DataService: no prepared atmospheric site for "${id}"`);
    return site;
  }
  getSettlementFocus(id: SettlementFocus): SettlementFocusDefinition {
    const focus = this.getSettlementFocuses().find(item => item.id === id);
    if (!focus) throw new Error(`DataService: no colonization settlement focus for "${id}"`);
    return focus;
  }
}