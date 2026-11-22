import * as THREE from 'three';

export interface PlanetSunlitGlowUniforms {
  readonly uSunlitGlowOpacity: THREE.IUniform<number>;
  readonly uSunlitGlowWidth: THREE.IUniform<number>;
  readonly uSunlitGlowColor: THREE.IUniform<THREE.Color>;
}

export interface PlanetSurfaceUniforms extends PlanetSunlitGlowUniforms {
  readonly [key: string]: THREE.IUniform<unknown>;
  readonly uBaseTexture: THREE.IUniform<THREE.Texture>;
  readonly uHasBaseTexture: THREE.IUniform<boolean>;
  readonly uWaterTexture: THREE.IUniform<THREE.Texture>;
  readonly uHasWaterTexture: THREE.IUniform<boolean>;
  readonly uWaterOpacity: THREE.IUniform<number>;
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
  readonly uBaseColor: THREE.IUniform<THREE.Color>;
  readonly uTintColor: THREE.IUniform<THREE.Color>;
  readonly uSunDirection: THREE.IUniform<THREE.Vector3>;
  readonly uLitBrightness: THREE.IUniform<number>;
  readonly uShadowOpacity: THREE.IUniform<number>;
  readonly uShadowTint: THREE.IUniform<THREE.Color>;
  readonly uTerminatorSoftness: THREE.IUniform<number>;
  readonly uLightingEnabled: THREE.IUniform<boolean>;
  readonly uLightingOverride: THREE.IUniform<number>;
  readonly uFocusOpacity: THREE.IUniform<number>;
}

export type PlanetSurfaceMaterial = THREE.ShaderMaterial & {
  uniforms: PlanetSurfaceUniforms;
};
