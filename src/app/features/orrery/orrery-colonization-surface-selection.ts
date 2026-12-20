import type {
  ColonizationRegionDefinition, ColonizationSurfaceCharacter, PhasePathVariant,
  OrdinarySettlementRecord, RegionProjection, SettlementDevelopmentStage,
} from '@app/core/models';
import { COLONIZATION_OVERLAY_STAGE, COLONIZATION_SURFACE_GEOMETRY,
  COLONIZATION_SURFACE_STAGE_CONFIG } from './orrery-colonization-surface.config';
import type { ColonizationSurfaceDescriptor,
  ColonizationSurfaceYearValues } from './orrery-colonization-surface.model';
import { getColonizationPopulationFraction } from './orrery-colonization-population';

const STAGE_ORDER: Readonly<Record<SettlementDevelopmentStage, number>> = {
  pioneer: 0, established: 1, developed: 2, highly_developed: 3,
};

export function selectColonizationSurfaceDescriptor(region: ColonizationRegionDefinition,
  settlement: OrdinarySettlementRecord, stage: SettlementDevelopmentStage,
  projection: RegionProjection | null): ColonizationSurfaceDescriptor {
  const stageConfig = COLONIZATION_SURFACE_STAGE_CONFIG[stage];
  return {
    settlementId: settlement.id,
    regionId: region.id,
    marine: settlement.environment === 'underwater',
    coordinates: region.center,
    bounds: region.surfaceVisual.bounds,
    stage,
    footprintScale: stageConfig.footprintScale,
    footprintOpacity: stageConfig.footprintOpacity,
    infrastructureMarks: stageConfig.infrastructureMarks,
    lightMarks: stageConfig.lightMarks,
    overlays: selectSurfaceCharacters(region, stage, projection),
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

export function getColonizationSurfaceYearValues(foundedYear: number, gameYear: number,
  population: number): ColonizationSurfaceYearValues {
  const age = Math.max(0, gameYear - foundedYear);
  const revealRange = 1 - COLONIZATION_SURFACE_GEOMETRY.minimumReveal;
  const reveal = Math.min(1, COLONIZATION_SURFACE_GEOMETRY.minimumReveal +
    age / COLONIZATION_SURFACE_GEOMETRY.revealYears * revealRange);
  return { reveal, lightIntensity: getColonizationPopulationFraction(population) };
}

export function findSurfaceProjection(region: ColonizationRegionDefinition,
  phaseId: string | null, variant: PhasePathVariant = 'default'): RegionProjection | null {
  if (!phaseId) return null;
  return region.projections.find((projection) => projection.phaseId === phaseId &&
    (projection.pathVariant === undefined || projection.pathVariant === variant)) ?? null;
}

export function getColonizationSurfaceSignature(descriptor: ColonizationSurfaceDescriptor): string {
  return [descriptor.regionId, descriptor.marine, descriptor.coordinates.latitude, descriptor.coordinates.longitude,
    descriptor.stage, descriptor.bounds.latitudeRadiusDegrees,
    descriptor.bounds.longitudeRadiusDegrees, descriptor.bounds.rotationDegrees,
    descriptor.overlays.join(',')].join('|');
}
