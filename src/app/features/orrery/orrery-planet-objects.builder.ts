import type { PlanetData } from '@app/core/models';
import * as THREE from 'three';
import {
  DEFAULT_ORRERY_GRID_OPTIONS,
  ORRERY_ORBIT_RING_CONFIG,
  ORRERY_PLANET_GEOMETRY_CONFIG,
} from './orrery-scene.config';
import type {
  OrreryOrbitMaterial,
  OrreryOrbitStyleOptions,
  OrreryPlanetLayerObject,
  PlanetObjects,
  PlanetOrreryConfig,
} from './orrery-scene.types';
import { createPlanetDayNightMaterial, createPlanetLayerMaterial } from './orrery-planet-materials';
import { ORBIT_RING_FRAGMENT_SHADER, ORBIT_RING_VERTEX_SHADER } from './orrery-shaders';

const PLANET_LAYER_ORDER = ['water', 'green', 'lava', 'cloud', 'cityLights'];

export function buildPlanetObjects(
  scene: THREE.Scene,
  planetData: PlanetData,
  config: PlanetOrreryConfig,
  orbitStyle: OrreryOrbitStyleOptions
): PlanetObjects {
  const startX = Math.cos(config.initialAngle) * config.orreryRadius;
  const startZ = Math.sin(config.initialAngle) * config.orreryRadius;
  const { ringMesh, ringMat, orbitHitMesh } = buildOrbitObjects(
    scene,
    planetData,
    config,
    orbitStyle
  );
  const planetMat = createPlanetDayNightMaterial(planetData);
  const planetMesh = new THREE.Mesh(
    new THREE.SphereGeometry(
      config.visualRadius,
      ORRERY_PLANET_GEOMETRY_CONFIG.widthSegments,
      ORRERY_PLANET_GEOMETRY_CONFIG.heightSegments
    ),
    planetMat
  );
  planetMesh.position.set(startX, 0, startZ);
  planetMesh.userData = { planetId: planetData.id };
  scene.add(planetMesh);

  const layerObjects = buildPlanetLayerObjects(scene, planetData, config, startX, startZ);
  const hitAreaMesh = new THREE.Mesh(
    new THREE.SphereGeometry(config.hitRadius, 16, 16),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitAreaMesh.position.set(startX, 0, startZ);
  hitAreaMesh.userData = { planetId: planetData.id };
  scene.add(hitAreaMesh);

  return {
    orbitMesh: ringMesh,
    planetMesh,
    planetMaterial: planetMat,
    layerObjects,
    hitAreaMesh,
    orbitHitMesh,
    orbitMaterial: ringMat,
  };
}

function buildOrbitObjects(
  scene: THREE.Scene,
  planetData: PlanetData,
  config: PlanetOrreryConfig,
  orbitStyle: OrreryOrbitStyleOptions
): {
  ringMesh: THREE.Mesh<THREE.RingGeometry, OrreryOrbitMaterial>;
  ringMat: OrreryOrbitMaterial;
  orbitHitMesh: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
} {
  const ringGeo = new THREE.RingGeometry(
    config.orreryRadius - ORRERY_ORBIT_RING_CONFIG.geometryWidth / 2,
    config.orreryRadius + ORRERY_ORBIT_RING_CONFIG.geometryWidth / 2,
    ORRERY_ORBIT_RING_CONFIG.segments
  );
  const ringMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(orbitStyle.color) },
      uOpacity: { value: orbitStyle.opacity ?? DEFAULT_ORRERY_GRID_OPTIONS.orbitOpacity },
      uRadius: { value: config.orreryRadius },
      uLineWidthPx: { value: ORRERY_ORBIT_RING_CONFIG.lineWidthPx },
    },
    vertexShader: ORBIT_RING_VERTEX_SHADER,
    fragmentShader: ORBIT_RING_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  }) as OrreryOrbitMaterial;
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.rotation.x = Math.PI / 2;
  ringMesh.userData = { planetId: planetData.id, interactionKind: 'orbit' };
  scene.add(ringMesh);

  const orbitHitMesh = new THREE.Mesh(
    new THREE.TorusGeometry(config.orreryRadius, ORRERY_ORBIT_RING_CONFIG.hitTubeRadius, 6, 96),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    })
  );
  orbitHitMesh.rotation.x = Math.PI / 2;
  orbitHitMesh.userData = { planetId: planetData.id, interactionKind: 'orbit-hit' };
  scene.add(orbitHitMesh);
  return { ringMesh, ringMat, orbitHitMesh };
}

function buildPlanetLayerObjects(
  scene: THREE.Scene,
  planetData: PlanetData,
  config: PlanetOrreryConfig,
  startX: number,
  startZ: number
): OrreryPlanetLayerObject[] {
  return PLANET_LAYER_ORDER.map((key, index): OrreryPlanetLayerObject | null => {
    const texturePath = planetData.visual.layerTextures[key];
    if (!texturePath) return null;

    const layerRadius =
      config.visualRadius *
      (1 + ORRERY_PLANET_GEOMETRY_CONFIG.layerSurfaceOffsetRatio * (index + 1));
    const layerGeo = new THREE.SphereGeometry(
      layerRadius,
      ORRERY_PLANET_GEOMETRY_CONFIG.widthSegments,
      ORRERY_PLANET_GEOMETRY_CONFIG.heightSegments
    );
    const layerMat = createPlanetLayerMaterial(planetData.id, key, texturePath);
    layerMat.polygonOffset = true;
    layerMat.polygonOffsetFactor = -(index + 1);
    layerMat.polygonOffsetUnits = -(index + 1);
    const layerMesh = new THREE.Mesh(layerGeo, layerMat);
    layerMesh.position.set(startX, 0, startZ);
    layerMesh.renderOrder = index + 1;
    layerMesh.userData = { planetId: planetData.id, layerKey: key };
    scene.add(layerMesh);
    return { key, mesh: layerMesh, material: layerMat };
  }).filter((entry): entry is OrreryPlanetLayerObject => entry !== null);
}
