import type {
  ColonizationRegionDefinition, ColonizationSurfaceCharacter, PhasePathVariant,
  RegionProjection, SettlementDevelopmentStage, SettlementState,
} from '@app/core/models';
import { COLONIZATION_OVERLAY_STAGE, COLONIZATION_SURFACE_GEOMETRY,
  COLONIZATION_SURFACE_STAGE_CONFIG } from './orrery-colonization-surface.config';
import type { ColonizationSurfaceDescriptor,
  ColonizationSurfaceYearValues } from './orrery-colonization-surface.model';

const STAGE_ORDER: Readonly<Record<SettlementDevelopmentStage, number>> = {
  pioneer: 0, established: 1, developed: 2, highly_developed: 3,
};

export function selectColonizationSurfaceDescriptor(region: ColonizationRegionDefinition,
  settlement: SettlementState, projection: RegionProjection | null): ColonizationSurfaceDescriptor {
  const stageConfig = COLONIZATION_SURFACE_STAGE_CONFIG[settlement.developmentStage];
  return {
    settlementId: settlement.id,
    regionId: region.id,
    coordinates: region.center,
    bounds: region.surfaceVisual.bounds,
    stage: settlement.developmentStage,
    footprintScale: stageConfig.footprintScale,
    footprintOpacity: stageConfig.footprintOpacity,
    infrastructureMarks: stageConfig.infrastructureMarks,
    lightMarks: stageConfig.lightMarks,
    overlays: selectSurfaceCharacters(region, settlement.developmentStage, projection),
    foundedYear: settlement.foundedYear,
  };
}

export function selectSurfaceCharacters(region: ColonizationRegionDefinition,
  stage: SettlementDevelopmentStage,
  projection: RegionProjection | null): readonly ColonizationSurfaceCharacter[] {
  const candidates = new Set<ColonizationSurfaceCharacter>(region.surfaceVisual.characterOverlays);
  if (projection && projection.mineralsStars >= 4) candidates.add('industrial');
  if (projection && projection.fertilityStars >= 4) candidates.add('agricultural');
  if (stage === 'highly_developed') candidates.add('dense');
  if (region.neighborRegionIds.length > 0) candidates.add('transport');
  if (region.surfaceVisual.conservationState === 'protected_edge') candidates.add('protected_edge');
  return [...candidates].filter((character) =>
    STAGE_ORDER[stage] >= STAGE_ORDER[COLONIZATION_OVERLAY_STAGE[character]]).sort();
}

export function getColonizationSurfaceYearValues(stage: SettlementDevelopmentStage,
  foundedYear: number, gameYear: number, settlementId: string): ColonizationSurfaceYearValues {
  const age = Math.max(0, gameYear - foundedYear);
  const revealRange = 1 - COLONIZATION_SURFACE_GEOMETRY.minimumReveal;
  const reveal = Math.min(1, COLONIZATION_SURFACE_GEOMETRY.minimumReveal +
    age / COLONIZATION_SURFACE_GEOMETRY.revealYears * revealRange);
  const stagePhase = STAGE_ORDER[stage] * 0.7;
  const identityPhase = stableCharacterSum(settlementId) % 11;
  const pulse = (Math.sin((gameYear - foundedYear) * 0.41 + stagePhase + identityPhase) + 1) / 2;
  return { reveal, lightIntensity: COLONIZATION_SURFACE_GEOMETRY.lightPulseMinimum +
    pulse * COLONIZATION_SURFACE_GEOMETRY.lightPulseRange };
}

export function findSurfaceProjection(region: ColonizationRegionDefinition,
  phaseId: string | null, variant: PhasePathVariant = 'default'): RegionProjection | null {
  if (!phaseId) return null;
  return region.projections.find((projection) => projection.phaseId === phaseId &&
    (projection.pathVariant === undefined || projection.pathVariant === variant)) ?? null;
}

export function getColonizationSurfaceSignature(descriptor: ColonizationSurfaceDescriptor): string {
  return [descriptor.regionId, descriptor.stage, descriptor.bounds.latitudeRadiusDegrees,
    descriptor.bounds.longitudeRadiusDegrees, descriptor.bounds.rotationDegrees,
    descriptor.overlays.join(',')].join('|');
}

function stableCharacterSum(value: string): number {
  let total = 0;
  for (let index = 0; index < value.length; index += 1) total += value.charCodeAt(index);
  return total;
}
