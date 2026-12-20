import type { PlanetData, PlanetState, PlanetTerraformingState } from '@app/core/models';
import type { PocGeographyMap } from '@app/core/models/colonization-geography.model';
import { controlledOceanProgress, selectOceanArtTier } from '@app/core/systems/colonization/colonization-ocean-geography';
import * as THREE from 'three';
import type { PlanetSurfaceMaterial } from './planet-surface.types';
import { requestOceanAtlas, resetOceanAtlas } from './planet-ocean-texture';

export interface PlanetOceanFrame {
  readonly planet: PlanetData;
  readonly state: PlanetState | undefined;
  readonly terraforming: PlanetTerraformingState | undefined;
  readonly impacted: boolean;
  readonly geography: PocGeographyMap | null;
}

export interface PlanetOceanTextureBinding {
  readonly request: typeof requestOceanAtlas;
  readonly reset: typeof resetOceanAtlas;
}

const TEXTURES: PlanetOceanTextureBinding = { request: requestOceanAtlas, reset: resetOceanAtlas };

/** Reconciles only saved water and impact state; no animation clock affects ocean growth. */
export function updatePlanetOcean(material: PlanetSurfaceMaterial, frame: PlanetOceanFrame,
  textures: PlanetOceanTextureBinding = TEXTURES): void {
  const { planet, state, terraforming, impacted, geography } = frame;
  const water = terraforming?.controlledWater;
  const impact = planet.id === 'venus' && impacted;
  const coverage = state?.waterCoveragePercent ?? planet.initialState.waterCoveragePercent ?? 0;
  if (!geography) {
    textures.reset(material);
    material.uniforms.uOceanAtlas.value = false;
    return;
  }
  const tier = impact ? selectOceanArtTier(coverage) : 50;
  const path = planet.visual.layerTextures[`ocean${tier}`];
  if (!path || !textures.request(material, planet.visual.layerTextures['water'], path)) {
    textures.reset(material);
    material.uniforms.uOceanAtlas.value = false;
    return;
  }
  const progress = impact ? (coverage > 0 ? 1 : 0)
    : water && terraforming ? controlledOceanProgress(water, terraforming.waterLevelKm3)
      : Math.min(1, coverage / 50);
  material.uniforms.uHasWaterTexture.value = true;
  material.uniforms.uOceanAtlas.value = true;
  material.uniforms.uOceanBaseline.value = (water?.initialCoveragePercent ?? coverage) > 0;
  material.uniforms.uOceanFull.value = impact && progress > 0;
  const points = material.uniforms.uOceanPoints.value;
  for (let index = 0; index < points.length; index += 1) {
    const point = geography.oceanGrowthPoints[index];
    if (!point) {
      points[index].set(0, 0, 0, 2);
      continue;
    }
    const longitude = THREE.MathUtils.degToRad(point.longitude);
    const latitude = THREE.MathUtils.degToRad(point.latitude);
    const radius = Math.max(0, (progress - point.startProgress) * point.growthDegreesPerProgress);
    points[index].set(Math.cos(latitude) * Math.cos(longitude), Math.sin(latitude),
      Math.cos(latitude) * Math.sin(longitude),
      radius <= 0 ? 2 : Math.cos(THREE.MathUtils.degToRad(Math.min(180, radius))));
  }
}
