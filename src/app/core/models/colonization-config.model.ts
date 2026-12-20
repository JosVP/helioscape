import type { ResourceStore } from './mercury-state.model';
import type {
  InvestmentPresetId, SettlementDevelopmentStage,
} from './colonization.model';
import type { ColonizationIdentityTuning } from './colonization-history.model';
import type { EarthSettlerPoolTuning } from './colonization-settler-pool.model';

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

export interface EarthSettlerRouteConfig {
  readonly destinationPlanetId: 'mars' | 'venus';
  readonly chemicalTransitYears: number;
  readonly fusionTransitYears: number;
}

export interface RegionalEconomyConfig {
  readonly materialProjectionStarDelta: number;
}

export interface DevelopmentStageConfig {
  readonly id: SettlementDevelopmentStage;
  readonly minimumPopulation: number;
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
  readonly settlerPool: EarthSettlerPoolTuning;
  readonly earthSettlerRoutes: readonly EarthSettlerRouteConfig[];
  readonly regionalEconomy: RegionalEconomyConfig;
  readonly baseFoundingDurationYears: number;
  readonly baseDevelopmentDurationYears: number;
  readonly minimumFoundingSettlers: number;
  readonly settlerStep: number;
  readonly developmentStages: readonly DevelopmentStageConfig[];
  readonly investmentPresets: readonly InvestmentPreset[];
}
