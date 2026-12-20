import type { ColonizationPlanetId } from './colonization.model';
import type { SettlementFocus } from './colonization-settlement.model';
import type { SettlementTier } from './colonization-settlement.model';

export type ColonizationHistoryKind = 'settlement_founded' | 'first_million'
  | 'centennial' | 'first_surface_descent' | 'capital_overtaken';

export type ColonizationTimelineKind = ColonizationHistoryKind
  | 'civilization' | 'terraforming_complete' | 'highly_developed';

export type SettlementIdentityTagId = 'planetary_capital' | 'first_settlement'
  | 'pioneer_city' | 'garden_city' | 'industrial_heartland'
  | 'coastal_metropolis' | 'atmospheric_pioneer' | 'marine_city'
  | 'terminator_city' | 'largest_city' | 'historic_capital' | 'first_cloud_settlement'
  | 'primary_agriculture_focus' | 'primary_mining_focus' | 'primary_city_focus'
  | 'secondary_agriculture_focus' | 'secondary_mining_focus' | 'secondary_city_focus'
  | 'region' | 'biome';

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
  readonly metropolisStages: readonly SettlementTier[];
  readonly tags: readonly SettlementIdentityTagDefinition[];
}

export interface SettlementNameSuggestion {
  readonly name: string;
  readonly regionId?: string;
}

export interface ColonizationHistoryTemplate {
  readonly id: string;
  readonly kind: ColonizationTimelineKind;
  readonly titleTemplate: string;
  readonly textTemplate: string;
  readonly notificationTitleTemplate?: string;
  readonly cultureEventId?: string;
}

export interface ColonizationSettlementSubtitleTemplates {
  readonly ordinary: string;
  readonly ordinarySecondary: string;
  readonly cloud?: string;
}

export interface ColonizationIdentityDefinition {
  readonly suggestedNames: readonly SettlementNameSuggestion[];
  readonly historyTemplates: readonly ColonizationHistoryTemplate[];
  readonly subtitleTemplates: ColonizationSettlementSubtitleTemplates;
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
