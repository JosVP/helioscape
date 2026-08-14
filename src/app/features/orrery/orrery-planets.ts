import type { PlanetData } from '@app/core/models';
import * as THREE from 'three';
import {
  buildAtmosphereGlow,
  buildPlanetObjects,
} from './orrery-scene.builder';
import { PLANET_ORBITS, isVisibleOrreryPlanetId } from './orrery-scene.config';
import type {
  OrreryAtmosphereGlowObject,
  OrreryBackdropPalette,
  OrreryMoonObject,
  OrreryOrbitMaterial,
  OrreryPlanetMaterial,
  OrreryVisualEffectsConfig,
} from './orrery-scene.types';

export interface OrreryPlanetCollections {
  readonly planetAngles: Map<string, number>;
  readonly planetMeshes: Map<string, THREE.Mesh>;
  readonly focusMeshes: Map<string, THREE.Mesh>;
  readonly hitAreaMeshes: Map<string, THREE.Mesh>;
  readonly orbitMaterials: Map<string, OrreryOrbitMaterial>;
  readonly planetMaterials: Map<string, OrreryPlanetMaterial>;
  readonly atmosphereGlows: Map<string, OrreryAtmosphereGlowObject>;
  readonly moons: Map<string, OrreryMoonObject>;
  readonly planetData: Map<string, PlanetData>;
  readonly raycastTargets: THREE.Object3D[];
}

export function buildOrreryPlanets(
  scene: THREE.Scene,
  planets: readonly PlanetData[],
  backdropPalette: OrreryBackdropPalette,
  visualEffectsConfig: OrreryVisualEffectsConfig,
  collections: OrreryPlanetCollections
): void {
  for (const planetData of planets) {
    if (!isVisibleOrreryPlanetId(planetData.id)) continue;
    const config = PLANET_ORBITS[planetData.id];
    if (!config) continue;
    collections.planetData.set(planetData.id, planetData);
    const built = buildPlanetObjects(scene, planetData, config, {
      color: backdropPalette.orbit,
      opacity: 0.2,
    });
    collections.planetMeshes.set(planetData.id, built.planetMesh);
    collections.focusMeshes.set(planetData.id, built.planetMesh);
    collections.planetMaterials.set(planetData.id, built.planetMaterial);
    collections.hitAreaMeshes.set(planetData.id, built.hitAreaMesh);
    collections.orbitMaterials.set(planetData.id, built.orbitMaterial);
    collections.raycastTargets.push(built.hitAreaMesh, built.planetMesh, built.orbitHitMesh, built.orbitMesh);
    collections.planetAngles.set(planetData.id, config.initialAngle);

    const atmosphereGlow = buildAtmosphereGlow(scene, planetData, config, visualEffectsConfig.atmosphereGlow);
    if (atmosphereGlow) collections.atmosphereGlows.set(planetData.id, atmosphereGlow);
  }
}

export function clearOrreryPlanetCollections(collections: OrreryPlanetCollections): void {
  collections.planetMeshes.clear();
  collections.focusMeshes.clear();
  collections.hitAreaMeshes.clear();
  collections.orbitMaterials.clear();
  collections.planetMaterials.clear();
  collections.atmosphereGlows.clear();
  collections.moons.clear();
  collections.planetAngles.clear();
  collections.planetData.clear();
  collections.raycastTargets.length = 0;
}
