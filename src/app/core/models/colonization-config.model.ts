import type { ResourceStore } from './mercury-state.model';
import type {
  InvestmentPresetId, SettlementDevelopmentStage, SettlementType,
} from './colonization.model';
import type { ColonizationIdentityTuning } from './colonization-history.model';

export interface ColonizationGrowthConfig {
  readonly baseAnnualGrowthRate: number;
  readonly baseGrowthEase: number;
  readonly habitabilityEasePerStar: number;
  readonly minimumGrowthEase: number;
  readonly maximumGrowthEase: number;
  readonly diminishingPopulationScale: number;
  readonly diminishingExponent: number;
  readonly habitabilityScaleReliefPerStar: number;
  readonly developmentDurationPressure: number;
  readonly engineeredSettlementHabitabilityStars: number;
}

export interface SettlerCadenceConfig {
  readonly cadenceYears: number;
  readonly settlersPerCadence: number;
}

export interface EarthSettlerRouteConfig {
  readonly destinationPlanetId: 'mars' | 'venus';
  readonly chemicalLaunchIntervalYears: number;
  readonly chemicalLaunchOffsetYears: number;
  readonly chemicalTransitYears: number;
  readonly fusionTransitYears: number;
}

export interface RegionalEconomyConfig {
  readonly industryPerMineralStar: number;
  readonly industryDiscountPerPoint: number;
  readonly maximumIndustryDiscount: number;
  readonly selfSufficiencyPerFertilityStar: number;
  readonly selfSufficiencyPerHabitabilityStar: number;
  readonly engineeredSupportBySettlementType: Readonly<Record<SettlementType, number>>;
  readonly selfSufficiencyMilestones: readonly number[];
  readonly materialProjectionStarDelta: number;
}

export interface DevelopmentStageConfig {
  readonly id: SettlementDevelopmentStage;
  readonly minimumPopulation: number;
  readonly minimumCompletedInvestments: number;
  readonly regionalOutputMultiplier: number;
  readonly growthEaseBonus: number;
  readonly developmentDurationMultiplier: number;
}

export interface InvestmentPreset {
  readonly id: InvestmentPresetId;
  readonly displayName: string;
  readonly opportunityCost: string;
  readonly durationMultiplier: number;
  readonly mercuryCost: Readonly<ResourceStore>;
}

export interface ColonizationSharedData {
  readonly identity: ColonizationIdentityTuning;
  readonly growth: ColonizationGrowthConfig;
  readonly settlerCadence: SettlerCadenceConfig;
  readonly earthSettlerRoutes: readonly EarthSettlerRouteConfig[];
  readonly regionalEconomy: RegionalEconomyConfig;
  readonly baseFoundingDurationYears: number;
  readonly baseDevelopmentDurationYears: number;
  readonly adjacentDurationMultiplier: number;
  readonly adjacentCostMultiplier: number;
  readonly strategicLeapCostMultiplier: number;
  readonly minimumFoundingSettlers: number;
  readonly settlerStep: number;
  readonly developmentStages: readonly DevelopmentStageConfig[];
  readonly investmentPresets: readonly InvestmentPreset[];
}

export interface ColonizationRegionEconomyModifiers {
  readonly industryMultiplier: number;
  readonly selfSufficiencyMultiplier: number;
  readonly engineeredSupport: number;
}

export interface SettlementRegionalOutput {
  readonly settlementId: string;
  readonly regionId: string | null;
  readonly mineralPotential: number;
  readonly fertilityPotential: number;
  readonly habitability: number;
  readonly unlockedMultiplier: number;
  readonly localIndustry: number;
  readonly fertilitySelfSufficiency: number;
  readonly habitabilitySelfSufficiency: number;
  readonly engineeredSelfSufficiency: number;
  readonly selfSufficiency: number;
}

export interface PlanetColonizationOutput {
  readonly localIndustry: number;
  readonly selfSufficiency: number;
  readonly industryDiscountRate: number;
  readonly settlements: readonly SettlementRegionalOutput[];
}
