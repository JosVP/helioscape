import type { SettlementDevelopmentStage } from '@app/core/models';

export interface ColonizationSurfaceStageConfig {
  readonly footprintScale: number;
  readonly footprintOpacity: number;
  readonly infrastructureMarks: number;
  readonly lightMarks: number;
}

/** Compact visual density by gameplay stage; values affect presentation only. */
export const COLONIZATION_SURFACE_STAGE_CONFIG = {
  pioneer: { footprintScale: 0.42, footprintOpacity: 0.45, infrastructureMarks: 1, lightMarks: 1 },
  established: { footprintScale: 0.62, footprintOpacity: 0.58, infrastructureMarks: 2, lightMarks: 3 },
  developed: { footprintScale: 0.82, footprintOpacity: 0.7, infrastructureMarks: 3, lightMarks: 5 },
  highly_developed: { footprintScale: 1, footprintOpacity: 0.82, infrastructureMarks: 4, lightMarks: 8 },
} as const satisfies Readonly<Record<SettlementDevelopmentStage, ColonizationSurfaceStageConfig>>;

export const COLONIZATION_SURFACE_GEOMETRY = {
  surfaceOffset: 1.012,
  contourOffset: 1.021,
  circleSegments: 24,
  contourSegments: 36,
  contourInnerRadius: 0.82,
  lightSizeFactor: 0.055,
  infrastructureSizeFactor: 0.11,
  roadWidthFactor: 0.025,
  revealYears: 12,
  minimumReveal: 0.35,
  lightPulseMinimum: 0.72,
  lightPulseRange: 0.28,
} as const;

export const COLONIZATION_OVERLAY_STAGE = {
  industrial: 'established',
  agricultural: 'established',
  dense: 'developed',
  transport: 'developed',
  protected_edge: 'pioneer',
} as const satisfies Readonly<Record<string, SettlementDevelopmentStage>>;
