import type { PlanetId } from './planet.model';
import type { ResourceStore } from './mercury-state.model';

export type ColonizationPlanetId = Extract<PlanetId, 'mars' | 'venus'>;
export type SettlementType = 'surface' | 'cloud' | 'marine' | 'terminator';
export type SettlementDevelopmentStage =
  'pioneer' | 'established' | 'developed' | 'highly_developed';
export type InvestmentPresetId = 'basic' | 'standard' | 'accelerated';

export interface RegionCoordinates {
  readonly latitude: number;
  readonly longitude: number;
}

export interface RegionProjection {
  readonly phaseId: string;
  readonly mineralsStars: number;
  readonly fertilityStars: number;
  readonly livabilityStars: number;
  readonly biome: string;
  readonly flags: readonly string[];
}

export interface ColonizationRegionDefinition {
  readonly id: string;
  readonly planetId: ColonizationPlanetId;
  readonly displayName: string;
  readonly center: RegionCoordinates;
  readonly neighborRegionIds: readonly string[];
  readonly foundingCostMultiplier: number;
  readonly establishmentYears: number;
  readonly strategicLeapAllowed: boolean;
  readonly currentValueLabel: string;
  readonly futureValueLabel: string;
  readonly projections: readonly RegionProjection[];
}

export type ColonizationUnlockRequirement =
  | { readonly type: 'choice_active'; readonly choiceId: string }
  | { readonly type: 'phase_progress'; readonly phaseId: string; readonly minimum: number }
  | { readonly type: 'venus_opening_decision'; readonly decision: 'wild' | 'europa_impact' }
  | { readonly type: 'europa_impacted' };

export interface ColonizationUnlockPolicy {
  readonly id: string;
  readonly settlementTypes: readonly SettlementType[];
  readonly requirements: readonly ColonizationUnlockRequirement[];
}

export interface ColonizationSettlementSeed {
  readonly id: string;
  readonly name: string;
  readonly type: SettlementType;
  readonly regionId: string | null;
  readonly population: number;
  readonly isCapital: boolean;
}

export interface ColonizationPlanetDefinition {
  readonly planetId: ColonizationPlanetId;
  readonly startingSettlers: number;
  readonly lockedReason: string;
  readonly regions: readonly ColonizationRegionDefinition[];
  readonly unlockPolicies: readonly ColonizationUnlockPolicy[];
  readonly startingSettlements: readonly ColonizationSettlementSeed[];
}

export interface DevelopmentStageConfig {
  readonly id: SettlementDevelopmentStage;
  readonly minimumPopulation: number;
  readonly regionalOutputMultiplier: number;
}

export interface InvestmentPreset {
  readonly id: InvestmentPresetId;
  readonly displayName: string;
  readonly opportunityCost: string;
  readonly durationMultiplier: number;
  readonly mercuryCost: Readonly<ResourceStore>;
}

export interface ColonizationSharedData {
  readonly baseAnnualGrowthRate: number;
  readonly livabilityGrowthRatePerStar: number;
  readonly selfSufficiencyPerFertilityStar: number;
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

export interface SettlementState {
  readonly id: string;
  readonly name: string;
  readonly planetId: ColonizationPlanetId;
  readonly regionId: string | null;
  readonly plannedRegionId: string | null;
  readonly type: SettlementType;
  readonly foundedYear: number;
  readonly population: number;
  readonly growthAnchorPopulation: number;
  readonly growthAnchorYear: number;
  readonly developmentStage: SettlementDevelopmentStage;
  readonly investedMercuryResources: Readonly<ResourceStore>;
  readonly identityTags: readonly string[];
  readonly isCapital: boolean;
}

interface CommitmentBase {
  readonly id: string;
  readonly planetId: ColonizationPlanetId;
  readonly settlementId: string;
  readonly settlersCommitted: number;
  readonly investmentPresetId: InvestmentPresetId;
  readonly mercuryCost: Readonly<ResourceStore>;
  readonly startedYear: number;
  readonly completionYear: number;
}

export interface FoundingCommitment extends CommitmentBase {
  readonly kind: 'founding';
  readonly settlementName: string;
  readonly settlementType: SettlementType;
  readonly regionId: string | null;
  readonly isCapital: boolean;
}

export interface DevelopmentCommitment extends CommitmentBase {
  readonly kind: 'development';
  readonly targetStage: SettlementDevelopmentStage;
}

export type ColonizationCommitment = FoundingCommitment | DevelopmentCommitment;

export interface PlanetColonizationState {
  readonly planetId: ColonizationPlanetId;
  readonly isUnlocked: boolean;
  readonly unlockedByPolicyId: string | null;
  readonly unlockedSettlementTypes: readonly SettlementType[];
  readonly availableSettlers: number;
  readonly selfSufficiency: number;
  readonly settlements: Readonly<Record<string, SettlementState>>;
  readonly commitments: readonly ColonizationCommitment[];
  readonly lastSimulatedYear: number;
}

export type ColonizationState = Readonly<
  Record<ColonizationPlanetId, PlanetColonizationState>
>;

export interface FoundingRequest {
  readonly planetId: ColonizationPlanetId;
  readonly settlementId: string;
  readonly settlementName: string;
  readonly settlementType: SettlementType;
  readonly regionId: string | null;
  readonly settlers: number;
  readonly investmentPresetId: InvestmentPresetId;
}

export interface DevelopmentRequest {
  readonly planetId: ColonizationPlanetId;
  readonly settlementId: string;
  readonly settlers: number;
  readonly investmentPresetId: InvestmentPresetId;
  readonly targetStage: SettlementDevelopmentStage;
}

export type ColonizationActionBlockReason =
  | 'colonization_locked'
  | 'settlement_type_locked'
  | 'unknown_region'
  | 'region_occupied'
  | 'strategic_leap_blocked'
  | 'invalid_settlers'
  | 'invalid_investment_preset'
  | 'insufficient_settlers'
  | 'insufficient_mercury_resources'
  | 'duplicate_commitment'
  | 'unknown_settlement'
  | 'invalid_development_stage'
  | 'threshold_not_reached';

export interface ColonizationActionEvaluation {
  readonly isValid: boolean;
  readonly reason: ColonizationActionBlockReason | null;
  readonly reasonLabel: string | null;
  readonly mercuryCost: Readonly<ResourceStore>;
  readonly durationYears: number;
  readonly isAdjacent: boolean;
  readonly isStrategicLeap: boolean;
}
