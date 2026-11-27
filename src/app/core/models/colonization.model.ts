import type { PlanetId } from './planet.model';
import type { ResourceStore } from './mercury-state.model';
import type { EarthSettlerTransit } from './earth-settler-transit.model';
import type { RegionProjection } from './colonization-projection.model';
import type {
  ColonizationRegionEconomyModifiers, ColonizationSharedData, DevelopmentStageConfig,
  InvestmentPreset,
} from './colonization-config.model';
import type { ColonizationSurfaceVisualDefinition } from './colonization-surface-visual.model';
import type {
  CloudSettlementBuildProject, CloudSettlementConfig, CloudSettlementOperatingState,
} from './colonization-cloud-settlement.model';
import type { VenusSettlementTransitionState } from './colonization-transition.model';
import type {
  ColonizationHistoricalFacts, ColonizationIdentityDefinition,
} from './colonization-history.model';

export type {
  ColonizationRegionEconomyModifiers, ColonizationSharedData, DevelopmentStageConfig,
  InvestmentPreset, PlanetColonizationOutput, SettlementRegionalOutput,
} from './colonization-config.model';

export type ColonizationPlanetId = Extract<PlanetId, 'mars' | 'venus'>;
export type SettlementType = 'surface' | 'cloud' | 'marine' | 'terminator';
export type SettlementDevelopmentStage =
  'pioneer' | 'established' | 'developed' | 'highly_developed';
export type InvestmentPresetId = 'basic' | 'standard' | 'accelerated';

export interface RegionCoordinates {
  readonly latitude: number;
  readonly longitude: number;
}

export interface ColonizationRegionDefinition {
  readonly id: string;
  readonly planetId: ColonizationPlanetId;
  readonly displayName: string;
  readonly center: RegionCoordinates;
  readonly neighborRegionIds: readonly string[];
  readonly foundingCostMultiplier: number;
  readonly establishmentDurationMultiplier: number;
  readonly strategicLeapAllowed: boolean;
  readonly economyModifiers: ColonizationRegionEconomyModifiers;
  readonly surfaceVisual: ColonizationSurfaceVisualDefinition;
  readonly currentValueLabel: string;
  readonly futureValueLabel: string;
  readonly projections: readonly RegionProjection[];
}

export type ColonizationUnlockRequirement =
  | { readonly type: 'choice_active'; readonly choiceId: string }
  | { readonly type: 'phase_progress'; readonly phaseId: string; readonly minimum: number }
  | { readonly type: 'venus_opening_decision'; readonly decision: 'wild' | 'europa_impact' }
  | { readonly type: 'europa_impacted' }
  | { readonly type: 'state_flag'; readonly flag: string };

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
}

export interface ColonizationPlanetDefinition {
  readonly planetId: ColonizationPlanetId;
  readonly startingSettlers: number;
  readonly lockedReason: string;
  readonly regions: readonly ColonizationRegionDefinition[];
  readonly unlockPolicies: readonly ColonizationUnlockPolicy[];
  readonly startingSettlements: readonly ColonizationSettlementSeed[];
  readonly identity: ColonizationIdentityDefinition;
  readonly cloudSettlements?: CloudSettlementConfig;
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
  readonly completedDevelopmentInvestments: number;
  readonly investedMercuryResources: Readonly<ResourceStore>;
  readonly isCapital: boolean;
  readonly cloudSettlementState: CloudSettlementOperatingState | null;
  readonly transitionState: VenusSettlementTransitionState | null;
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
  readonly earthSettlerReserve: number;
  readonly earthSettlerQueue: number;
  readonly earthSettlerTransits: readonly EarthSettlerTransit[];
  readonly settlements: Readonly<Record<string, SettlementState>>;
  readonly commitments: readonly ColonizationCommitment[];
  readonly lastSimulatedYear: number;
  readonly lastSettlerGrantYear: number;
  readonly lastProjectionPhaseId: string | null;
  readonly completedTransitionIds: readonly string[];
  readonly cloudSettlementProjects: Readonly<Record<string, CloudSettlementBuildProject>>;
  readonly historicalFacts: ColonizationHistoricalFacts;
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
  | 'invalid_settlement_name'
  | 'duplicate_settlement_name'
  | 'threshold_not_reached';

export interface ColonizationActionEvaluation {
  readonly isValid: boolean;
  readonly reason: ColonizationActionBlockReason | null;
  readonly reasonLabel: string | null;
  readonly mercuryCost: Readonly<ResourceStore>;
  readonly baseMercuryCost: Readonly<ResourceStore>;
  readonly durationYears: number;
  readonly isAdjacent: boolean;
  readonly isStrategicLeap: boolean;
  readonly connectionCostMultiplier: number;
  readonly industryDiscountRate: number;
}
