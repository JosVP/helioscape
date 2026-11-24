import type { ResourceStore } from './mercury-state.model';

export type VenusTransitionPath =
  | 'terrestrial'
  | 'marine'
  | 'remain_aloft'
  | 'terminator';

export type VenusTransitionStatus = 'planned' | 'committed' | 'completed';

export interface VenusTransitionCapability {
  readonly id: string;
  readonly path: VenusTransitionPath;
  readonly displayName: string;
  readonly description: string;
  readonly targetType: 'surface' | 'marine' | 'cloud' | 'terminator';
  readonly requiredTechIds: readonly string[];
  readonly requiredChoiceIds: readonly string[];
  readonly requiredOpeningDecision?: 'wild' | 'europa_impact';
  readonly allowedSurfaceStates: readonly ('land' | 'coastal' | 'submerged')[];
  readonly minimumOceanCoveragePercent: number;
  readonly minimumHabitabilityStars: number;
  readonly minimumSolarDayEarthDays?: number;
  readonly maximumInstances?: number;
  readonly durationYears: number;
  readonly cost: Readonly<ResourceStore>;
  readonly isIrreversible: boolean;
}

export interface VenusSettlementTransitionState {
  readonly capabilityId: string;
  readonly path: VenusTransitionPath;
  readonly status: VenusTransitionStatus;
  readonly destinationRegionId: string | null;
  readonly committedYear: number | null;
  readonly completionYear: number | null;
  readonly completedYear: number | null;
  readonly cost: Readonly<ResourceStore>;
}

export interface VenusTransitionEvaluation {
  readonly isPlannable: boolean;
  readonly isExecutable: boolean;
  readonly reasons: readonly string[];
  readonly capability: VenusTransitionCapability;
}

export interface MarineEnvironmentState {
  readonly depthMetres: number;
  readonly protectionPercent: number;
}
