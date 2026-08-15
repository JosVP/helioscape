import type { PlanetData } from '@app/core/models';
import * as THREE from 'three';
import type { OrreryPlanetCollections } from './orrery-planets';
import type { OrreryRenderVectors } from './orrery-renderer';
import { createOrreryShipmentRenderState } from './orrery-shipments';
import type {
  OrreryAtmosphereGlowObject,
  OrreryOrbitMaterial,
  OrreryPlanetMaterial,
  OrreryShipmentRenderState,
} from './orrery-scene.types';

export function createOrreryPlanetCollections(): OrreryPlanetCollections {
  return {
    planetAngles: new Map<string, number>(),
    planetMeshes: new Map<string, THREE.Mesh>(),
    focusMeshes: new Map<string, THREE.Mesh>(),
    hitAreaMeshes: new Map<string, THREE.Mesh>(),
    orbitMaterials: new Map<string, OrreryOrbitMaterial>(),
    planetMaterials: new Map<string, OrreryPlanetMaterial>(),
    atmosphereGlows: new Map<string, OrreryAtmosphereGlowObject>(),
    moons: new Map(),
    planetData: new Map<string, PlanetData>(),
    raycastTargets: [],
  };
}

export function createOrreryRenderVectors(): OrreryRenderVectors {
  return {
    glowWorldPosition: new THREE.Vector3(),
    glowSunWorldPosition: new THREE.Vector3(),
    glowScreenPosition: new THREE.Vector3(),
    glowSunScreenPosition: new THREE.Vector3(),
    sunSpriteCameraDirection: new THREE.Vector3(),
    sunSpriteWorldPosition: new THREE.Vector3(),
  };
}

export function createOrreryShipmentState(): OrreryShipmentRenderState {
  return createOrreryShipmentRenderState();
}
