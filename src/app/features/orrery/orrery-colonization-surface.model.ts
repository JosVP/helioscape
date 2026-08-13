import type {
  ColonizationPlanetDefinition, ColonizationSurfaceBounds, ColonizationSurfaceCharacter,
  PlanetColonizationState, RegionCoordinates, SettlementDevelopmentStage,
} from '@app/core/models';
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
}

export interface ColonizationSurfaceYearValues {
  readonly reveal: number;
  readonly lightIntensity: number;
}

export interface ColonizationSurfaceDescriptor {
  readonly settlementId: string;
  readonly regionId: string;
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
  readonly currentPhaseId: string | null;
  readonly gameYear: number;
  readonly definition: ColonizationPlanetDefinition | null;
  readonly state: PlanetColonizationState | null;
}

export interface ColonizationSurfaceResource {
  readonly group: THREE.Group;
  readonly signature: string;
  readonly descriptor: ColonizationSurfaceDescriptor;
  readonly opacityMaterials: readonly ColonizationOpacityMaterial[];
  readonly lightMaterials: readonly THREE.PointsMaterial[];
  readonly baseScale: THREE.Vector2;
}

export interface ColonizationOpacityMaterial {
  readonly material: THREE.Material;
  readonly opacity: number;
}

export interface ColonizationContourResource {
  readonly group: THREE.Group;
  readonly material: THREE.MeshBasicMaterial;
  readonly kind: 'candidate' | 'selected';
}

export interface ColonizationSurfaceInspection {
  readonly settlementIds: readonly string[];
  readonly contourRegionIds: readonly string[];
  readonly geometries: number;
  readonly materials: number;
}
