import type {
  ColonizationPlanetId, SettlementDevelopmentStage,
} from './colonization.model';

export type ColonizationHistoryKind = 'settlement_founded' | 'first_million'
  | 'centennial' | 'first_surface_descent' | 'capital_overtaken' | 'capital_relocated';

export type SettlementIdentityTagId = 'planetary_capital' | 'first_settlement'
  | 'pioneer_city' | 'garden_city' | 'industrial_heartland' | 'frontier_city'
  | 'coastal_metropolis' | 'atmospheric_pioneer' | 'marine_city'
  | 'terminator_city' | 'largest_city' | 'historic_capital' | 'first_cloud_city';

export interface SettlementIdentityTagDefinition {
  readonly id: SettlementIdentityTagId;
  readonly label: string;
}

export interface ColonizationIdentityTuning {
  readonly minimumNameLength: number;
  readonly maximumNameLength: number;
  readonly firstMillionPopulation: number;
  readonly centennialYears: number;
  readonly gardenMinimumFertilityStars: number;
  readonly industrialMinimumMineralStars: number;
  readonly metropolisStages: readonly SettlementDevelopmentStage[];
  readonly tags: readonly SettlementIdentityTagDefinition[];
}

export interface SettlementNameSuggestion {
  readonly name: string;
  readonly regionId?: string;
}

export interface ColonizationHistoryTemplate {
  readonly id: string;
  readonly kind: ColonizationHistoryKind;
  readonly titleTemplate: string;
  readonly textTemplate: string;
  readonly notificationTitleTemplate?: string;
  readonly cultureEventId?: string;
}

/** Optional authored hook. Capital relocation is illegal without one of these records. */
export interface CapitalRelocationChoice {
  readonly id: string;
  readonly targetSettlementId: string;
  readonly cultureEventId: string;
}

export interface ColonizationIdentityDefinition {
  readonly suggestedNames: readonly SettlementNameSuggestion[];
  readonly historyTemplates: readonly ColonizationHistoryTemplate[];
  readonly capitalRelocationChoices?: readonly CapitalRelocationChoice[];
}

export interface SettlementHistoryFact {
  readonly settlementId: string;
  readonly year: number;
}

export interface CapitalOvertakingFact {
  readonly capitalSettlementId: string;
  readonly overtakingSettlementId: string;
  readonly year: number;
}

export interface ColonizationHistoricalFacts {
  readonly firstMillion: SettlementHistoryFact | null;
  readonly centennials: Readonly<Record<string, number>>;
  readonly firstSurfaceDescent: SettlementHistoryFact | null;
  readonly formerCapitalSettlementIds: readonly string[];
  readonly capitalOvertaking: CapitalOvertakingFact | null;
}

export interface SettlementIdentityTagView {
  readonly id: SettlementIdentityTagId;
  readonly label: string;
}

export interface ColonizationTimelineEntry {
  readonly id: string;
  readonly year: number;
  readonly planetId: ColonizationPlanetId;
  readonly settlementId: string | null;
  readonly templateId: string;
  readonly title: string;
  readonly text: string;
}

export interface SettlementNameValidation {
  readonly isValid: boolean;
  readonly normalizedName: string;
  readonly reason: string | null;
}
