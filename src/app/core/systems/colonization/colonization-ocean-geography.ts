import type { PocGeographyMap, PocOceanGrowthPoint } from '../../models/colonization-geography.model';
import type { ControlledWaterState, PlanetTerraformingState } from '../../models/terraforming-state.model';
import type { PlanetState } from '../../models/planet-state.model';
import type { ColonizationPlanetId } from '../../models/colonization.model';
import type { DataService } from '../../services/data.service';

export type OceanRegionState = 'land' | 'coastal' | 'submerged';
export type OceanArtTier = 40 | 50 | 60 | 70;

export interface OceanGeographyInput {
  readonly map: PocGeographyMap;
  readonly terraforming: PlanetTerraformingState | undefined;
  readonly coveragePercent: number;
  readonly impactComplete: boolean;
}

export interface OceanWorldSnapshot {
  readonly planets: Readonly<Record<string, PlanetState>>;
  readonly venusImpactComplete: boolean;
}

export function getOceanGeographyInput(data: DataService, planetId: ColonizationPlanetId,
  terraforming: PlanetTerraformingState | undefined, world: OceanWorldSnapshot): OceanGeographyInput {
  const planet = world.planets[planetId];
  if (!planet) throw new Error(`Missing planet state for ${planetId} ocean geography`);
  return { map: data.getColonizationPocGeography(planetId), terraforming,
    coveragePercent: planet.waterCoveragePercent ?? 0,
    impactComplete: planetId === 'venus' && world.venusImpactComplete };
}

export interface OceanRegionGeography {
  readonly tier: OceanArtTier;
  readonly progress: number;
  readonly state: OceanRegionState;
  readonly localWaterPresent: boolean;
  readonly safeFromFutureFlooding: boolean;
}

export function deriveOceanRegionGeography(input: OceanGeographyInput,
  regionId: string): OceanRegionGeography {
  if (!Number.isFinite(input.coveragePercent) || input.coveragePercent < 0 ||
      input.coveragePercent > 100) throw new RangeError('Invalid ocean coverage');
  const band = input.map.oceanHeightBands[regionId];
  const anchor = input.map.boundaries.find(boundary => boundary.regionId === regionId)?.interiorAnchor;
  if (band === undefined || !anchor) throw new Error(`Missing provisional ocean geography for ${regionId}`);
  const water = input.terraforming?.controlledWater;
  const tier = input.impactComplete ? selectOceanArtTier(input.coveragePercent) : 50;
  const progress = input.impactComplete ? (input.coveragePercent > 0 ? 1 : 0)
    : water && input.terraforming
      ? controlledOceanProgress(water, input.terraforming.waterLevelKm3)
      : Math.min(1, input.coveragePercent / tier);
  if (!Number.isFinite(progress) || progress < 0 || progress > 1) {
    throw new RangeError('Invalid ocean coverage');
  }
  const visible = isOceanGrowthVisible(anchor[0], anchor[1], progress, input.map.oceanGrowthPoints);
  const state = classifyOceanRegion(band, tier, visible);
  return { tier, progress, state, localWaterPresent: state !== 'land',
    safeFromFutureFlooding: band >= tier / 10 };
}

export function selectOceanArtTier(coveragePercent: number): OceanArtTier {
  if (!Number.isFinite(coveragePercent) || coveragePercent < 0 || coveragePercent > 100) {
    throw new RangeError('Ocean coverage must be between zero and one hundred percent');
  }
  if (coveragePercent <= 45) return 40;
  if (coveragePercent <= 55) return 50;
  if (coveragePercent <= 65) return 60;
  return 70;
}

export function classifyOceanRegion(heightBand: number, tier: OceanArtTier,
  waterPresent: boolean): OceanRegionState {
  if (!Number.isSafeInteger(heightBand) || heightBand < 0 || heightBand > 10) {
    throw new RangeError('Ocean region height band must be a whole number from zero to ten');
  }
  if (!waterPresent || heightBand > tier / 10) return 'land';
  return heightBand === tier / 10 ? 'coastal' : 'submerged';
}

export function controlledOceanProgress(water: ControlledWaterState, waterLevelKm3: number): number {
  if (!Number.isFinite(waterLevelKm3) || waterLevelKm3 < water.initialVolumeKm3
    || !Number.isFinite(water.targetVolumeKm3) || water.targetVolumeKm3 <= 0
    || !Number.isFinite(water.capPercent) || water.capPercent <= 0
    || !Number.isFinite(water.initialCoveragePercent) || water.initialCoveragePercent < 0
    || water.initialCoveragePercent >= water.capPercent) {
    throw new RangeError('Invalid controlled ocean progress');
  }
  const delivered = Math.min(1, (waterLevelKm3 - water.initialVolumeKm3) / water.targetVolumeKm3);
  // Match the pre-import 50% artwork tier, regardless of the sampled 48-52% cap.
  const initial = Math.min(1, water.initialCoveragePercent / 50);
  return initial + (1 - initial) * delivered;
}

export function isOceanGrowthVisible(longitude: number, latitude: number, progress: number,
  points: readonly PocOceanGrowthPoint[]): boolean {
  if (![longitude, latitude, progress].every(Number.isFinite)
    || longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90
    || progress < 0 || progress > 1) throw new RangeError('Invalid ocean growth coordinates or progress');
  const radians = Math.PI / 180;
  const lat = latitude * radians;
  return points.some(point => {
    const radius = Math.max(0, (progress - point.startProgress) * point.growthDegreesPerProgress);
    if (radius <= 0) return false;
    const pointLat = point.latitude * radians;
    const cosine = Math.sin(lat) * Math.sin(pointLat)
      + Math.cos(lat) * Math.cos(pointLat) * Math.cos((longitude - point.longitude) * radians);
    return Math.acos(Math.max(-1, Math.min(1, cosine))) <= radius * radians;
  });
}
