import type { PhasePathVariant, TerraformingPhase } from './terraforming.model';

export type ProjectionSurfaceState = 'land' | 'future_coast' | 'coastal' | 'submerged';

export interface RegionProjection {
  readonly phaseId: string;
  readonly pathVariant?: PhasePathVariant;
  readonly requiredChoiceIds?: readonly string[];
  readonly mineralsStars: number;
  readonly fertilityStars: number;
  readonly habitabilityStars: number;
  readonly biome: string;
  readonly surfaceState: ProjectionSurfaceState;
  readonly flags: readonly string[];
  /** Present only on derived POC ocean projections; never an authored phase field. */
  readonly oceanTraitSource?: { readonly purpose: 'poc'; readonly notice: string };
}

export type ProjectionUnavailableReason =
  | 'terraforming_state_unavailable'
  | 'phase_unavailable'
  | 'phase_not_on_active_path'
  | 'region_projection_unavailable';

export interface AvailableRegionProjection {
  readonly status: 'available';
  readonly phaseId: string;
  readonly phaseLabel: string;
  readonly pathVariant: PhasePathVariant;
  readonly isProjected: boolean;
  readonly projection: RegionProjection;
}

export interface UnavailableRegionProjection {
  readonly status: 'unavailable';
  readonly phaseId: string | null;
  readonly phaseLabel: string | null;
  readonly pathVariant: PhasePathVariant;
  readonly isProjected: boolean;
  readonly reason: ProjectionUnavailableReason;
}

export type RegionProjectionLookup = AvailableRegionProjection | UnavailableRegionProjection;

export interface ColonizationProjectionPhaseOption {
  readonly selectionId: string | null;
  readonly phaseId: string | null;
  readonly label: string;
  readonly phaseLabel: string;
  readonly order: number;
  readonly pathVariant: PhasePathVariant;
  readonly isCurrent: boolean;
}

export interface ColonizationProjectionTimeline {
  readonly currentPhaseId: string | null;
  readonly pathVariant: PhasePathVariant;
  readonly options: readonly ColonizationProjectionPhaseOption[];
}

export interface ProjectionLookupInput {
  readonly phase: TerraformingPhase | null;
  readonly phaseId: string | null;
  readonly activeVariant: PhasePathVariant;
  readonly activeChoiceIds: readonly string[];
  readonly isProjected: boolean;
}
