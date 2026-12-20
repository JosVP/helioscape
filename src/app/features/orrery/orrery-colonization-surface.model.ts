import type {
  ColonizationPlanetDefinition, ColonizationState, ColonizationSurfaceBounds, ColonizationSurfaceCharacter,
  DevelopmentStageConfig, PlanetColonizationState, PlanetTerraformingState, PocGeographyMap,
  RegionCoordinates, SettlementDevelopmentStage,
} from '@app/core/models';
import type { PreparedAtmosphericSiteDefinition }
  from '@app/core/models/colonization-prepared-atmospheric-site.model';
import type * as THREE from 'three';

export interface ColonizationSurfacePalette {
  readonly urban: string;
  readonly fields: string;
  readonly infrastructure: string;
  readonly transport: string;
  readonly protectedEdge: string;
  readonly lights: string;
  readonly candidateContour: string;
  readonly selectedContour: string;
  readonly boundaryWidthPixels: number;
}

export interface ColonizationSurfaceYearValues {
  readonly reveal: number;
  readonly lightIntensity: number;
}

export interface ColonizationSurfaceDescriptor {
  readonly settlementId: string;
  readonly regionId: string;
  readonly marine: boolean;
  readonly coordinates: RegionCoordinates;
  readonly bounds: ColonizationSurfaceBounds;
  readonly stage: SettlementDevelopmentStage;
  readonly footprintScale: number;
  readonly footprintOpacity: number;
  readonly infrastructureMarks: number;
  readonly lightMarks: number;
  readonly overlays: readonly ColonizationSurfaceCharacter[];
  readonly foundedYear: number;
}

export interface ColonizationSurfaceFrame {
  readonly focusedPlanetId: string | null;
  readonly activeModePlanetId: string | null;
  readonly selectedRegionId: string | null;
  readonly selectedSettlementId: string | null;
  readonly hoveredRegionId: string | null;
  readonly suggestionsDismissed: boolean;
  readonly transportSource?: ColonizationState;
  readonly currentPhaseId: string | null;
  readonly terraforming: PlanetTerraformingState | undefined;
  readonly gameYear: number;
  readonly definition: ColonizationPlanetDefinition | null;
  readonly state: PlanetColonizationState | null;
  readonly developmentStages: readonly DevelopmentStageConfig[];
  readonly geography: PocGeographyMap | null;
  readonly atmosphericSites: readonly PreparedAtmosphericSiteDefinition[] | null;
}

export interface ColonizationSurfaceResource {
  readonly group: THREE.Group;
  readonly signature: string;
  readonly descriptor: ColonizationSurfaceDescriptor;
  readonly opacityMaterials: readonly ColonizationOpacityMaterial[];
  readonly lightMaterials: readonly THREE.PointsMaterial[];
  readonly baseScale: THREE.Vector2;
  reveal: number;
  lightIntensity: number;
}

export interface ColonizationOpacityMaterial {
  readonly material: THREE.Material;
  readonly opacity: number;
}

export interface ColonizationSurfaceInspection {
  readonly settlementIds: readonly string[];
  readonly geometries: number;
  readonly materials: number;
}
