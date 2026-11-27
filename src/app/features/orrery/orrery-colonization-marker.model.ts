import type { ProjectionSurfaceState } from '@app/core/models';

export type ColonizationMarkerKind = 'candidate' | 'commitment' | 'settlement' |
  'cloud-settlement' | 'marine-city' | 'terminator-city';
export type ColonizationMarkerProjection = ProjectionSurfaceState | 'unavailable' | null;

export interface ColonizationMarkerView {
  readonly regionId: string | null;
  readonly settlementId?: string;
  readonly label: string;
  readonly ariaLabel: string;
  readonly kind: ColonizationMarkerKind;
  readonly xPercent: number;
  readonly yPercent: number;
  readonly selected: boolean;
  readonly projectionOverlay: ColonizationMarkerProjection;
}
