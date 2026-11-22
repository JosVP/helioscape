import * as THREE from 'three';
import type { OrreryShipmentColorPalette } from './orrery-shipment-style.model';
import type {
  PlanetSurfaceMaterial,
  PlanetSurfaceUniforms,
} from '@app/shared/rendering/planet-surface.types';

export interface OrreryBackdropPalette {
  readonly grid: string;
  readonly orbit: string;
  readonly orbitHover: string;
}

export interface OrreryGridOptions {
  readonly color: string;
  readonly opacity?: number;
  readonly showRadialSpokes?: boolean;
  readonly radialSpokeCount?: number;
  readonly yOffset?: number;
}

export interface OrreryOrbitStyleOptions {
  readonly color: string;
  readonly opacity?: number;
}

export interface OrreryDayNightLightingOptions {
  readonly enabled?: boolean;
  readonly litSideBrightness?: number;
  readonly darkSideShadowOpacity?: number;
  readonly darkSideShadowTint?: string;
  /** Higher values widen the soft transition between day and night. */
  readonly terminatorSoftness?: number;
  readonly cityLightsIntensity?: number;
}

export interface OrreryPixelateConfig {
  readonly enabled: boolean;
  readonly pixelSize: number;
}

export interface OrrerySunGlowConfig {
  readonly enabled: boolean;
  /** Resolved CSS token color. */
  readonly color: string;
  readonly size: number;
  readonly intensity: number;
  readonly textureSize?: number;
}

export interface OrrerySunShineConfig {
  readonly enabled: boolean;
  /** Resolved CSS token color. */
  readonly color: string;
  readonly size: number;
  readonly intensity: number;
  readonly textureSize?: number;
}

export interface OrreryAtmosphereGlowConfig {
  readonly enabled: boolean;
  readonly thickness: number;
  readonly intensity: number;
  readonly textureSize?: number;
}

export interface OrreryVisualEffectsConfig {
  /** Target render/update FPS for the visual scene; null keeps browser-native RAF cadence. */
  readonly fps: number | null;
  readonly pixelate: OrreryPixelateConfig;
  readonly sunGlow: OrrerySunGlowConfig;
  readonly sunShine: OrrerySunShineConfig;
  readonly atmosphereGlow: OrreryAtmosphereGlowConfig;
}

export interface OrreryShipmentVisualConfig {
  readonly dotSizePx: number;
  readonly trailOpacity: number;
  readonly trailLength: number;
  readonly colors: OrreryShipmentColorPalette;
}

export type OrreryPlanetUniforms = PlanetSurfaceUniforms;
export type OrreryPlanetMaterial = PlanetSurfaceMaterial;

export interface OrreryMoonObject {
  readonly id: string;
  readonly nativeParentId: string;
  parentId: string;
  readonly nativeOrreryPosition: THREE.Vector3;
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  readonly hitArea: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  readonly orbit: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
  readonly transitTrail: THREE.Line<THREE.BufferGeometry, THREE.ShaderMaterial>;
  transitStartPosition: THREE.Vector3 | null;
  transitEndPosition: THREE.Vector3 | null;
  readonly orbitSpeed: number;
  readonly rotationSpeed: number;
  readonly axialTiltDegrees: number;
  angle: number;
  rotationAngle: number;
}

export interface OrreryOrbitUniforms {
  readonly [key: string]: THREE.IUniform<unknown>;
  readonly uColor: THREE.IUniform<THREE.Color>;
  readonly uOpacity: THREE.IUniform<number>;
  readonly uRadius: THREE.IUniform<number>;
  readonly uLineWidthPx: THREE.IUniform<number>;
}

export type OrreryOrbitMaterial = THREE.ShaderMaterial & { uniforms: OrreryOrbitUniforms };

export interface OrrerySunGlowObjects {
  readonly sprite: THREE.Sprite;
  readonly material: THREE.SpriteMaterial;
  readonly texture: THREE.CanvasTexture;
}

export interface OrrerySunShineObjects {
  readonly sprite: THREE.Sprite;
  readonly material: THREE.SpriteMaterial;
  readonly texture: THREE.CanvasTexture;
}

export interface OrreryAtmosphereUniforms {
  readonly [key: string]: THREE.IUniform<unknown>;
  readonly uGlowTexture: THREE.IUniform<THREE.CanvasTexture>;
  readonly uColor: THREE.IUniform<THREE.Color>;
  readonly uOpacity: THREE.IUniform<number>;
  readonly uFocusOpacity: THREE.IUniform<number>;
  readonly uSphereCenterView: THREE.IUniform<THREE.Vector3>;
  readonly uSphereRadius: THREE.IUniform<number>;
  readonly uPerspective: THREE.IUniform<boolean>;
}

export type OrreryAtmosphereMaterial = THREE.ShaderMaterial & {
  uniforms: OrreryAtmosphereUniforms;
};

export interface OrreryAtmosphereGlowObject {
  readonly planetId: string;
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, OrreryAtmosphereMaterial>;
  readonly material: OrreryAtmosphereMaterial;
  readonly texture: THREE.CanvasTexture;
  readonly staticIntensity: number;
}

export interface PlanetOrreryConfig {
  /** Distance from the sun in Three.js units. */
  readonly orreryRadius: number;
  /** Physical semi-major axis used by shipment transfer timing. */
  readonly orbitalRadiusAu: number;
  /** Orbital period relative to Earth = 1.0. Used to derive angular velocity. */
  readonly orbitalPeriod: number;
  /** Starting angle in radians, spreads planets visually at game start. */
  readonly initialAngle: number;
  /** Radius of the visible planet sphere. */
  readonly visualRadius: number;
  /** Radius of the invisible hit-area sphere used for raycasting (~2x visual). */
  readonly hitRadius: number;
}

export interface OrreryShipmentTrailLine extends THREE.Line<
  THREE.BufferGeometry,
  THREE.ShaderMaterial
> {}

export interface OrreryShipmentIconSprite extends THREE.Sprite {}

export interface OrreryShipmentRenderState {
  readonly group: THREE.Group;
  readonly trailLines: OrreryShipmentTrailLine[];
  readonly dotMeshes: OrreryShipmentIconSprite[];
  readonly curves: Map<string, import('./orrery-transit-trajectory').OrreryTransitCurve>;
  readonly dysonPanelFlights: Map<
    string,
    import('./orrery-dyson-panel-flight').OrreryDysonPanelFlight
  >;
  visualGameYear: number | null;
  lastAuthoritativeGameYear: number | null;
}

export interface PlanetObjects {
  readonly orbitMesh: THREE.Mesh<THREE.RingGeometry, OrreryOrbitMaterial>;
  readonly planetMesh: THREE.Mesh;
  readonly planetMaterial: OrreryPlanetMaterial;
  readonly hitAreaMesh: THREE.Mesh;
  readonly orbitHitMesh: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
  readonly orbitMaterial: OrreryOrbitMaterial;
}
