import type { PlanetId } from './planet.model';
import type { ResourceStore } from './mercury-state.model';
import type { EarthSettlerTransit } from './earth-settler-transit.model';
import type { RegionProjection } from './colonization-projection.model';
import type {
  ColonizationSharedData, DevelopmentStageConfig, InvestmentPreset,
} from './colonization-config.model';
import type { ColonizationSurfaceVisualDefinition } from './colonization-surface-visual.model';
import type {
  CloudSettlementBuildProject, CloudSettlementConfig, CloudSettlementOperatingState,
} from './colonization-cloud-settlement.model';
import type { VenusSettlementTransitionState } from './colonization-transition.model';
import type { ColonizationHistoricalFacts, ColonizationIdentityDefinition } from './colonization-history.model';
import type { RegionalOrCloudSettlementRecord } from './colonization-settlement.model';
import type {
  CloudSettlementFocus, OrdinarySettlementEnvironment, SettlementFocus,
} from './colonization-settlement.model';
import type { ColonyResourceAmounts } from './colonization-economy.model';
import type { ColonizationMilestoneHistory } from './colonization-milestone.model';
import type { TerminatorCityRecord, ResearchOutpostRecord } from './colonization-site.model';
import type { TerminatorConstructionProject } from './colonization-terminator-construction.model';
import type { TerminatorRelocationPlan } from './colonization-terminator-relocation.model';
import type { ResearchOutpostConstructionProject } from './colonization-outpost-construction.model';
import type { OuterResearchOutpostWorlds } from './colonization-outpost-world.model';
import type { EarthSettlerPoolState } from './colonization-settler-pool.model';
import type { MercuryAnnualResourceLedger } from './mercury-annual-resource-ledger.model';
export type {
  OuterResearchOutpostPlanetId, OuterResearchOutpostWorldState, OuterResearchOutpostWorlds,
  ResearchOutpostPlanetId, ResearchOutpostWorldState,
} from './colonization-outpost-world.model';

export type {
  ColonizationSharedData, DevelopmentStageConfig, InvestmentPreset,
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
  readonly surfaceVisual: ColonizationSurfaceVisualDefinition;
  readonly currentValueLabel: string;
  readonly futureValueLabel: string;
  readonly projections: readonly RegionProjection[];
}

export type ColonizationUnlockRequirement =
  | { readonly type: 'choice_active'; readonly choiceId: string }
  | { readonly type: 'phase_progress'; readonly phaseId: string; readonly minimum: number }
  | { readonly type: 'tech_completed'; readonly techId: string }
  | { readonly type: 'always_available_active'; readonly optionId: string }
  | { readonly type: 'venus_opening_decision'; readonly decision: 'wild' | 'europa_impact' }
  | { readonly type: 'europa_impacted' }
  | { readonly type: 'state_flag'; readonly flag: string };

export interface ColonizationUnlockPolicy {
  readonly id: string;
  readonly settlementTypes: readonly SettlementType[];
  readonly requirements: readonly ColonizationUnlockRequirement[];
}

interface SettlementSeedBase {
  readonly id: string;
  readonly name: string;
  readonly population: number;
}

export interface OrdinarySettlementSeed extends SettlementSeedBase {
  readonly kind: 'ordinary';
  readonly regionId: string;
  readonly environment: OrdinarySettlementEnvironment;
  readonly primaryFocus: SettlementFocus;
  readonly secondaryFocus: null;
}

export interface CloudSettlementSeed extends SettlementSeedBase {
  readonly kind: 'cloud';
  readonly siteId: string;
  readonly primaryFocus: CloudSettlementFocus;
}

export type ColonizationSettlementSeed = OrdinarySettlementSeed | CloudSettlementSeed;

export interface ColonizationPlanetDefinition {
  readonly planetId: ColonizationPlanetId;
  readonly lockedReason: string;
  readonly regions: readonly ColonizationRegionDefinition[];
  readonly unlockPolicies: readonly ColonizationUnlockPolicy[];
  readonly startingSettlements: readonly ColonizationSettlementSeed[];
  readonly identity: ColonizationIdentityDefinition;
  readonly cloudSettlements?: CloudSettlementConfig;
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
  readonly regionId: string;
  readonly environment: OrdinarySettlementEnvironment;
  readonly primaryFocus: SettlementFocus;
}

export type ColonizationCommitment = FoundingCommitment;

export interface PlanetColonizationState {
  readonly planetId: ColonizationPlanetId;
  readonly isUnlocked: boolean;
  readonly unlockedByPolicyId: string | null;
  readonly unlockedSettlementTypes: readonly SettlementType[];
  readonly earthSettlerTransits: readonly EarthSettlerTransit[];
  readonly fundedSupportCohorts: readonly FundedSupportCohort[];
  readonly settlements: Readonly<Record<string, RegionalOrCloudSettlementRecord>>;
  readonly capitalSettlementId: string | null;
  readonly terminatorCities: Readonly<Record<string, TerminatorCityRecord>>;
  readonly terminatorProjects: Readonly<Record<string, TerminatorConstructionProject>>;
  readonly terminatorRelocation: TerminatorRelocationPlan | null;
  readonly researchOutposts: Readonly<Record<string, ResearchOutpostRecord>>;
  readonly researchOutpostProjects: Readonly<Record<string, ResearchOutpostConstructionProject>>;
  readonly reserves: Readonly<ColonyResourceAmounts>;
  readonly milestoneHistory: ColonizationMilestoneHistory;
  readonly cloudSettlementOperatingStates: Readonly<Record<string, CloudSettlementOperatingState>>;
  readonly venusTransitions: Readonly<Record<string, VenusSettlementTransitionState>>;
  readonly commitments: readonly ColonizationCommitment[];
  readonly lastSimulatedYear: number;
  readonly lastProjectionPhaseId: string | null;
  readonly completedTransitionIds: readonly string[];
  readonly cloudSettlementProjects: Readonly<Record<string, CloudSettlementBuildProject>>;
  readonly historicalFacts: ColonizationHistoricalFacts;
}

export interface FundedSupportCohort {
  readonly id: string;
  readonly settlementId: string;
  readonly source: 'founding' | 'settler_arrival';
  readonly arrivalYear: number;
  readonly residentCount: number;
}

export type ColonizationState = Readonly<Record<ColonizationPlanetId, PlanetColonizationState>> & {
  readonly earthSettlerPool: EarthSettlerPoolState;
  readonly annualResourceLedger: MercuryAnnualResourceLedger | null;
  readonly outerWorldResearchOutposts: OuterResearchOutpostWorlds;
};

export interface FoundingRequest {
  readonly planetId: ColonizationPlanetId;
  readonly settlementId: string;
  readonly settlementName: string;
  readonly regionId: string;
  readonly environment: OrdinarySettlementEnvironment;
  readonly primaryFocus: SettlementFocus;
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
