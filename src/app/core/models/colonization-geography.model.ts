import type { GeographicCoverageDomain, RegionBoundary,
  UnassignedGeography } from './colonization-geometry.model';
import type { RegionRecommendation } from './colonization-recommendation.model';
import type { ReachRegionIdentity, RegionGraphReport } from './colonization-reach.model';
import type { ColonizationPlanetId } from './colonization.model';
import type { PlanetId } from './planet.model';
import type { PocVenusVisuals } from './colonization-poc-venus-visual.model';
import type { PocVenusLandingSite } from './colonization-poc-venus-landing.model';
import type { PhasePathVariant } from './terraforming.model';

export type RegionGeographyCategory = 'surface' | 'coastal' | 'shallow_water' | 'deep_water';

export interface AuthoredRegionCharacteristics {
  readonly mineralsStars: number;
  readonly fertilityStars: number;
  readonly habitabilityStars: number;
  readonly biome: string;
  readonly coastline?: string;
}

export interface AuthoredGeographyProjection {
  readonly projectionId: string;
  readonly category: RegionGeographyCategory;
  readonly characteristics: AuthoredRegionCharacteristics;
}

/** Properties separate from boundaries, joined by region ID; no eligibility. */
export interface RegionGeographyProperties extends ReachRegionIdentity {
  readonly name: string;
  readonly subtitle: string;
  readonly category: RegionGeographyCategory;
  readonly current?: AuthoredRegionCharacteristics;
  readonly projections?: readonly AuthoredGeographyProjection[];
  readonly cloudSiteIds?: readonly string[];
  readonly pointOfInterestIds?: readonly string[];
}

/** Only sample maps accepted in this slice; cannot authorize production founding.
 * Coverage may be a partial planet. Regions plus explicit unassigned areas must
 * partition exactly this domain. Neighbor IDs are independently authoritative.
 */
export interface SampleGeographyMap {
  readonly id: string;
  readonly planetId: PlanetId;
  readonly purpose: 'sample';
  readonly description: string;
  readonly coordinateSystem: 'planar-equirectangular-degrees';
  readonly dateline: 'split';
  readonly poles: 'explicit-planar-edges';
  readonly coverage: GeographicCoverageDomain;
  readonly regions: readonly RegionGeographyProperties[];
  readonly boundaries: readonly RegionBoundary[];
  readonly unassigned: readonly UnassignedGeography[];
  readonly recommendations?: readonly RegionRecommendation[];
}

/** Explicitly provisional geometry for gameplay experiments; never production authority. */
export interface PocOceanGrowthPoint {
  readonly longitude: number;
  readonly latitude: number;
  readonly startProgress: number;
  readonly growthDegreesPerProgress: number;
}

export interface PocOceanTraitStars {
  readonly fertilityStars: number;
  readonly habitabilityStars: number;
}

export interface PocOceanTraitOverride {
  readonly regionId: string;
  readonly phaseId: string;
  readonly pathVariant?: PhasePathVariant;
  readonly requiredChoiceIds?: readonly string[];
  readonly dry: PocOceanTraitStars;
  readonly submerged: PocOceanTraitStars;
}

export interface PocOceanTraitAlternatives {
  readonly purpose: 'poc';
  readonly notice: string;
  readonly defaultSource: 'phase_projection';
  readonly overrides: readonly PocOceanTraitOverride[];
}

export interface PocGeographyMap {
  readonly id: string;
  readonly planetId: ColonizationPlanetId;
  readonly purpose: 'poc';
  readonly notice: string;
  readonly underwaterBiome: string;
  readonly oceanTraitAlternatives: PocOceanTraitAlternatives;
  readonly oceanHeightBands: Readonly<Record<string, number>>;
  readonly oceanGrowthPoints: readonly PocOceanGrowthPoint[];
  readonly regions: readonly ReachRegionIdentity[];
  readonly boundaries: readonly RegionBoundary[];
  readonly recommendations?: readonly RegionRecommendation[];
  readonly venusVisuals?: PocVenusVisuals;
  readonly venusLandingSites?: readonly PocVenusLandingSite[];
}

export interface GeographyValidationReport {
  readonly graph: RegionGraphReport;
}

export interface ValidatedSampleGeography {
  readonly map: SampleGeographyMap;
  readonly report: GeographyValidationReport;
}