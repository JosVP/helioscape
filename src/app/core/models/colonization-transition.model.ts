import type { ResourceStore } from './mercury-state.model';
import type { RegionFoundingBlockedReason } from './colonization-reach.model';
import type { OrdinarySettlementEnvironment } from './colonization-settlement.model';

export type VenusTransitionPath =
  | 'terrestrial'
  | 'marine'
  | 'remain_aloft';

export type VenusTransitionStatus = 'planned' | 'committed' | 'completed';

export interface VenusTransitionCapability {
  readonly id: string;
  readonly path: VenusTransitionPath;
  readonly displayName: string;
  readonly description: string;
  readonly targetType: 'surface' | 'marine' | 'cloud';
  readonly requiredTechIds: readonly string[];
  readonly requiredChoiceIds: readonly string[];
  readonly allowedSurfaceStates: readonly ('land' | 'coastal' | 'submerged')[];
  readonly minimumOceanCoveragePercent: number;
  readonly minimumHabitabilityStars: number;
  readonly durationYears: number;
  readonly cost: Readonly<ResourceStore>;
  readonly isIrreversible: boolean;
}

export interface VenusSettlementTransitionState {
  readonly capabilityId: string;
  readonly path: VenusTransitionPath;
  readonly status: VenusTransitionStatus;
  readonly destinationRegionId: string | null;
  readonly destinationEnvironment: OrdinarySettlementEnvironment | null;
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
  readonly destinationEnvironment: OrdinarySettlementEnvironment | null;
  readonly reachBlockReason?: RegionFoundingBlockedReason | 'environment_ineligible';
}
