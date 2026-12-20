import type { ActiveOrreryShipmentDot, EuropaImpactMissionState, PlanetBioState, PlanetState,
  PlanetTerraformingState } from '@app/core/models';
import * as THREE from 'three';
import type { PlanetRotationClockService } from '@app/shared/rendering/planet-rotation-clock.service';
import type { OrreryPlanetRotationController } from './orrery-planet-rotation-controller';
import type { OrreryCameraFrame } from './orrery-camera-controller';
import { renderOrreryFrame } from './orrery-frame';
import type { OrreryPlanetCollections } from './orrery-planets';
import type { OrreryPostProcessing } from './orrery-post-processing';
import type {
  PlanetOrreryConfig,
  OrrerySunGlowObjects,
  OrrerySunShineObjects,
  OrreryShipmentRenderState,
  OrreryShipmentVisualConfig,
  OrreryVisualEffectsConfig,
} from './orrery-scene.types';
import type { OrreryAsteroidBelt } from './orrery-asteroid-belt';
import type { OrreryDysonSwarm } from './orrery-dyson-swarm';
import type { OrreryInfrastructureController } from './orrery-infrastructure-controller';
import type { PocGeographyMap } from '@app/core/models/colonization-geography.model';

export interface OrreryRendererInput {
  readonly isPaused: boolean;
  readonly planetsState: Record<string, PlanetState | undefined>;
  readonly terraforming: Record<string, PlanetTerraformingState>;
  readonly oceanGeography?: Readonly<Record<string, PocGeographyMap>>;
  readonly earthFlags: Record<string, boolean>;
  readonly bioPhases: Record<string, PlanetBioState>;
  readonly europaImpacted: boolean;
  readonly europaImpactMission: EuropaImpactMissionState;
  readonly dysonCoverage: number;
  readonly frameMultiplier: number;
  readonly timestampMs: number;
  readonly visualElapsedMs: number;
  readonly rotationClock: PlanetRotationClockService;
  readonly planetRotation: OrreryPlanetRotationController;
  readonly updateCamera: () => OrreryCameraFrame;
  readonly beforeRender: () => void;
  readonly camera: THREE.OrthographicCamera | THREE.PerspectiveCamera;
  readonly scene: THREE.Scene;
  readonly renderer: THREE.WebGLRenderer;
  readonly postProcessing: OrreryPostProcessing;
  readonly visualEffectsConfig: OrreryVisualEffectsConfig;
  readonly hoveredPlanetId: string | null;
  readonly externalHoveredPlanetId: string | null;
  readonly selectedPlanetId: string | null;
  readonly hiddenBodyOpacity: number;
  readonly moonVisibilityOpacity: number;
  readonly orbitBaseColor: string;
  readonly orbitHoverColor: string;
  readonly dysonSwarm: OrreryDysonSwarm;
  readonly sunGlow: OrrerySunGlowObjects | null;
  readonly sunShine: OrrerySunShineObjects | null;
  readonly asteroidBelt: OrreryAsteroidBelt;
  readonly currentGameYear: number;
  readonly activeShipmentDots: readonly ActiveOrreryShipmentDot[];
  readonly shipmentVisualConfig: OrreryShipmentVisualConfig;
  readonly shipmentRenderState: OrreryShipmentRenderState;
  readonly moonTransitFadeDurationYears: number;
  readonly infrastructureController?: OrreryInfrastructureController;
  readonly planetOrbitEntries: [string, PlanetOrreryConfig][];
  readonly planetCollections: OrreryPlanetCollections;
  readonly vectors: OrreryRenderVectors;
}

export interface OrreryRenderVectors {
  readonly glowWorldPosition: THREE.Vector3;
  readonly glowSunWorldPosition: THREE.Vector3;
  readonly glowScreenPosition: THREE.Vector3;
  readonly glowSunScreenPosition: THREE.Vector3;
  readonly sunSpriteCameraDirection: THREE.Vector3;
  readonly sunSpriteWorldPosition: THREE.Vector3;
}

export function renderOrrerySceneFrame(input: OrreryRendererInput): void {
  const c = input.planetCollections;
  const v = input.vectors;
  renderOrreryFrame({
    isPaused: input.isPaused,
    planetsState: input.planetsState,
    terraforming: input.terraforming,
    oceanGeography: input.oceanGeography,
    earthFlags: input.earthFlags,
    bioPhases: input.bioPhases,
    europaImpacted: input.europaImpacted,
    europaImpactMission: input.europaImpactMission,
    dysonCoverage: input.dysonCoverage,
    frameMultiplier: input.frameMultiplier,
    timestampMs: input.timestampMs,
    visualElapsedMs: input.visualElapsedMs,
    rotationClock: input.rotationClock,
    planetRotation: input.planetRotation,
    updateCamera: input.updateCamera,
    beforeRender: input.beforeRender,
    camera: input.camera,
    scene: input.scene,
    renderer: input.renderer,
    composer: input.postProcessing.composer,
    visualEffectsConfig: input.visualEffectsConfig,
    hoveredPlanetId: input.hoveredPlanetId,
    externalHoveredPlanetId: input.externalHoveredPlanetId,
    selectedPlanetId: input.selectedPlanetId,
    hiddenBodyOpacity: input.hiddenBodyOpacity,
    moonVisibilityOpacity: input.moonVisibilityOpacity,
    orbitBaseColor: input.orbitBaseColor,
    orbitHoverColor: input.orbitHoverColor,
    dysonSwarm: input.dysonSwarm,
    sunGlow: input.sunGlow,
    sunShine: input.sunShine,
    asteroidBelt: input.asteroidBelt,
    currentGameYear: input.currentGameYear,
    activeShipmentDots: input.activeShipmentDots,
    shipmentVisualConfig: input.shipmentVisualConfig,
    shipmentRenderState: input.shipmentRenderState,
    moonTransitFadeDurationYears: input.moonTransitFadeDurationYears,
    infrastructureController: input.infrastructureController,
    planetOrbitEntries: input.planetOrbitEntries,
    planetAngles: c.planetAngles,
    planetMeshes: c.planetMeshes,
    hitAreaMeshes: c.hitAreaMeshes,
    orbitMaterials: c.orbitMaterials,
    planetMaterials: c.planetMaterials,
    atmosphereGlows: c.atmosphereGlows,
    moons: c.moons,
    planetData: c.planetData,
    glowWorldPosition: v.glowWorldPosition,
    glowSunWorldPosition: v.glowSunWorldPosition,
    glowScreenPosition: v.glowScreenPosition,
    glowSunScreenPosition: v.glowSunScreenPosition,
    sunSpriteCameraDirection: v.sunSpriteCameraDirection,
    sunSpriteWorldPosition: v.sunSpriteWorldPosition,
  });
}
