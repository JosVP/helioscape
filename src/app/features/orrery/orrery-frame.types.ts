import type { ActiveOrreryShipmentDot, EuropaImpactMissionState, PlanetBioState, PlanetData,
  PlanetState, PlanetTerraformingState } from '@app/core/models';
import * as THREE from 'three';
import type { PlanetRotationClockService } from '@app/shared/rendering/planet-rotation-clock.service';
import type { OrreryCameraFrame } from './orrery-camera-controller';
import type {
  OrreryAtmosphereGlowObject,
  OrreryMoonObject,
  OrreryOrbitMaterial,
  OrreryPlanetMaterial,
  OrrerySunGlowObjects,
  OrrerySunShineObjects,
  OrreryShipmentRenderState,
  OrreryShipmentVisualConfig,
  OrreryVisualEffectsConfig,
  PlanetOrreryConfig,
} from './orrery-scene.types';
import type { OrreryAsteroidBelt } from './orrery-asteroid-belt';
import type { OrreryDysonSwarm } from './orrery-dyson-swarm';
import type { OrreryPlanetRotationController } from './orrery-planet-rotation-controller';
import type { OrreryInfrastructureController } from './orrery-infrastructure-controller';
import type { PocGeographyMap } from '@app/core/models/colonization-geography.model';

export interface OrreryFrameParams {
  isPaused: boolean;
  planetsState: Record<string, PlanetState | undefined>;
  terraforming: Record<string, PlanetTerraformingState>;
  oceanGeography?: Readonly<Record<string, PocGeographyMap>>;
  earthFlags: Record<string, boolean>;
  bioPhases: Record<string, PlanetBioState>;
  europaImpacted: boolean;
  europaImpactMission: EuropaImpactMissionState;
  dysonCoverage: number;
  frameMultiplier: number;
  timestampMs: number;
  visualElapsedMs: number;
  rotationClock: PlanetRotationClockService;
  planetRotation: OrreryPlanetRotationController;
  updateCamera: () => OrreryCameraFrame;
  beforeRender: () => void;
  camera: THREE.OrthographicCamera | THREE.PerspectiveCamera;
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  composer: { render(): void } | null;
  visualEffectsConfig: OrreryVisualEffectsConfig;
  hoveredPlanetId: string | null;
  externalHoveredPlanetId: string | null;
  selectedPlanetId: string | null;
  hiddenBodyOpacity: number;
  moonVisibilityOpacity: number;
  orbitBaseColor: string;
  orbitHoverColor: string;
  dysonSwarm: OrreryDysonSwarm;
  sunGlow: OrrerySunGlowObjects | null;
  sunShine: OrrerySunShineObjects | null;
  asteroidBelt: OrreryAsteroidBelt;
  currentGameYear: number;
  activeShipmentDots: readonly ActiveOrreryShipmentDot[];
  shipmentVisualConfig: OrreryShipmentVisualConfig;
  shipmentRenderState: OrreryShipmentRenderState;
  moonTransitFadeDurationYears: number;
  infrastructureController?: OrreryInfrastructureController;
  planetOrbitEntries: Array<[string, PlanetOrreryConfig]>;
  planetAngles: Map<string, number>;
  planetMeshes: Map<string, THREE.Mesh>;
  hitAreaMeshes: Map<string, THREE.Mesh>;
  orbitMaterials: Map<string, OrreryOrbitMaterial>;
  planetMaterials: Map<string, OrreryPlanetMaterial>;
  atmosphereGlows: Map<string, OrreryAtmosphereGlowObject>;
  moons: Map<string, OrreryMoonObject>;
  planetData: Map<string, PlanetData>;
  glowWorldPosition: THREE.Vector3;
  glowSunWorldPosition: THREE.Vector3;
  glowScreenPosition: THREE.Vector3;
  glowSunScreenPosition: THREE.Vector3;
  sunSpriteCameraDirection: THREE.Vector3;
  sunSpriteWorldPosition: THREE.Vector3;
}
