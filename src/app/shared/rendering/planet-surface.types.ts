import * as THREE from 'three';

export interface PlanetSunlitGlowUniforms {
  readonly uSunlitGlowOpacity: THREE.IUniform<number>;
  readonly uSunlitGlowWidth: THREE.IUniform<number>;
  readonly uSunlitGlowColor: THREE.IUniform<THREE.Color>;
}

export interface PlanetRegionOverlayStyle {
  readonly enabled: boolean;
  readonly selectedSlot: number | null;
  readonly hoveredSlot: number | null;
  readonly boundaryColor: string;
  readonly selectedColor: string;
  readonly hoveredColor: string;
  readonly boundaryOpacity: number;
  readonly boundaryWidthPixels: number;
  readonly selectedOpacity: number;
  readonly hoveredOpacity: number;
}

export interface PlanetSurfaceUniforms extends PlanetSunlitGlowUniforms {
  readonly [key: string]: THREE.IUniform<unknown>;
  readonly uBaseTexture: THREE.IUniform<THREE.Texture>;
  readonly uHasBaseTexture: THREE.IUniform<boolean>;
  readonly uWaterTexture: THREE.IUniform<THREE.Texture>;
  readonly uHasWaterTexture: THREE.IUniform<boolean>;
  readonly uWaterOpacity: THREE.IUniform<number>;
  readonly uOceanAtlas: THREE.IUniform<boolean>;
  readonly uOceanBaseline: THREE.IUniform<boolean>;
  readonly uOceanFull: THREE.IUniform<boolean>;
  readonly uOceanPoints: THREE.IUniform<THREE.Vector4[]>;
  readonly uGreenTexture: THREE.IUniform<THREE.Texture>;
  readonly uHasGreenTexture: THREE.IUniform<boolean>;
  readonly uGreenOpacity: THREE.IUniform<number>;
  readonly uLavaTexture: THREE.IUniform<THREE.Texture>;
  readonly uHasLavaTexture: THREE.IUniform<boolean>;
  readonly uLavaOpacity: THREE.IUniform<number>;
  readonly uCloudTexture: THREE.IUniform<THREE.Texture>;
  readonly uHasCloudTexture: THREE.IUniform<boolean>;
  readonly uCloudOpacity: THREE.IUniform<number>;
  readonly uCloudOffset: THREE.IUniform<number>;
  readonly uCityLightsTexture: THREE.IUniform<THREE.Texture>;
  readonly uHasCityLightsTexture: THREE.IUniform<boolean>;
  readonly uCityLightsIntensity: THREE.IUniform<number>;
  readonly uRegionMaskTexture: THREE.IUniform<THREE.Texture>;
  readonly uHasRegionMask: THREE.IUniform<boolean>;
  readonly uRegionReachTexture: THREE.IUniform<THREE.Texture>;
  readonly uHasRegionReach: THREE.IUniform<boolean>;
  readonly uRegionReachHeight: THREE.IUniform<number>;
  readonly uRegionOverlayEnabled: THREE.IUniform<boolean>;
  readonly uSelectedRegionSlot: THREE.IUniform<number>;
  readonly uHoveredRegionSlot: THREE.IUniform<number>;
  readonly uRegionBoundaryColor: THREE.IUniform<THREE.Color>;
  readonly uRegionSelectedColor: THREE.IUniform<THREE.Color>;
  readonly uRegionHoveredColor: THREE.IUniform<THREE.Color>;
  readonly uRegionBoundaryOpacity: THREE.IUniform<number>;
  readonly uRegionBoundaryWidth: THREE.IUniform<number>;
  readonly uRegionSelectedOpacity: THREE.IUniform<number>;
  readonly uRegionHoveredOpacity: THREE.IUniform<number>;
  readonly uBaseColor: THREE.IUniform<THREE.Color>;
  readonly uTintColor: THREE.IUniform<THREE.Color>;
  readonly uSunDirection: THREE.IUniform<THREE.Vector3>;
  readonly uLitBrightness: THREE.IUniform<number>;
  readonly uShadowOpacity: THREE.IUniform<number>;
  readonly uShadowTint: THREE.IUniform<THREE.Color>;
  readonly uTerminatorSoftness: THREE.IUniform<number>;
  readonly uLightingEnabled: THREE.IUniform<boolean>;
  readonly uLightingOverride: THREE.IUniform<number>;
  readonly uColonizationLightingMix: THREE.IUniform<number>;
  readonly uFocusOpacity: THREE.IUniform<number>;
}

export type PlanetSurfaceMaterial = THREE.ShaderMaterial & {
  uniforms: PlanetSurfaceUniforms;
};
