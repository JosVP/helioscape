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
  PlanetObjects,
  PlanetOrreryConfig,
} from './orrery-scene.types';
import { createPlanetDayNightMaterial } from './orrery-planet-materials';
import { ORBIT_RING_FRAGMENT_SHADER, ORBIT_RING_VERTEX_SHADER } from './orrery-shaders';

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
  addPlanetRings(planetMesh, planetData, config);
  planetMesh.position.set(startX, 0, startZ);
  planetMesh.userData = { planetId: planetData.id };
  scene.add(planetMesh);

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
    hitAreaMesh,
    orbitHitMesh,
    orbitMaterial: ringMat,
  };
}

function addPlanetRings(
  planetMesh: THREE.Mesh,
  planetData: PlanetData,
  config: PlanetOrreryConfig,
): void {
  const rings = planetData.visual.rings;
  if (!rings) return;
  const material = new THREE.MeshBasicMaterial({
    color: rings.color,
    transparent: true,
    opacity: rings.opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  material.userData['baseOpacity'] = rings.opacity;
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(
      config.visualRadius * rings.innerRadiusScale,
      config.visualRadius * rings.outerRadiusScale,
      128,
    ),
    material,
  );
  mesh.name = `${planetData.id}-rings`;
  mesh.rotation.x = Math.PI / 2;
  planetMesh.add(mesh);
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
