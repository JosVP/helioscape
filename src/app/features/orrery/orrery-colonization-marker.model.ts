import type { ProjectionSurfaceState, SettlementDevelopmentStage } from '@app/core/models';
import type { SettlementFocus } from '@app/core/models/colonization-settlement.model';
import type { ResearchOutpostPlanetId } from '@app/core/models';

export type ColonizationMarkerKind = 'candidate' | 'suggestion' | 'commitment' | 'settlement' |
  'cloud-settlement' | 'marine-city' | 'terminator-city' | 'research-outpost';
export type ColonizationMarkerProjection = ProjectionSurfaceState | 'unavailable' | null;

export interface ColonizationMarkerView {
  readonly regionId: string | null;
  readonly settlementId?: string;
  readonly planetId?: ResearchOutpostPlanetId;
  readonly label: string;
  readonly ariaLabel: string;
  readonly kind: ColonizationMarkerKind;
  readonly xPercent: number;
  readonly yPercent: number;
  readonly selected: boolean;
  readonly populationScale: number;
  readonly roleIcons: readonly SettlementFocus[];
  readonly stage: SettlementDevelopmentStage | null;
  readonly projectionOverlay: ColonizationMarkerProjection;
  readonly sourcePurpose?: 'poc';
  readonly sourceNotice?: string;
}
