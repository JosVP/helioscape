import type { JovianMoonMissionState, MoonData, PlanetTerraformingState } from '@app/core/models';
import { createMoonGeometry } from '@app/shared/rendering/moon-geometry';
import * as THREE from 'three';
import type { OrreryMoonObject } from './orrery-scene.types';
import { createTransitTrail, updateTransitMoon } from './orrery-moon-transit';
import { loadOrrerySvgTexture } from './orrery-textures';

const MOON_TEXTURE_PATH = '/assets/ai/svg/planets/textures/moon-surface-placeholder.svg';
const DEGREES_TO_RADIANS = Math.PI / 180;
const moonOrbitPosition = new THREE.Vector3();

export interface OrreryMoonBuildCollections {
  readonly moons: Map<string, OrreryMoonObject>;
  readonly focusMeshes: Map<string, THREE.Mesh>;
  readonly raycastTargets: THREE.Object3D[];
}

export function buildOrreryMoons(
  scene: THREE.Scene,
  definitions: readonly MoonData[],
  collections: OrreryMoonBuildCollections,
  orbitColor: string,
): void {
  const texture = loadOrrerySvgTexture(MOON_TEXTURE_PATH, 'moon-surface');
  for (const definition of definitions) {
    const material = new THREE.MeshBasicMaterial({
      color: definition.visual.color,
      map: texture,
      transparent: true,
    });
    const mesh = new THREE.Mesh(createMoonGeometry(definition.id, definition.visual), material);
    mesh.name = definition.id;
    mesh.position.fromArray(definition.visual.nativeOrreryPosition);
    mesh.userData = {
      bodyId: definition.id,
      moonId: definition.id,
      parentId: definition.nativeParentId,
    };
    const hitArea = createHitArea(definition);
    const orbit = createOrbit(definition, orbitColor);
    const transitTrail = createTransitTrail(definition.visual.color);
    scene.add(orbit, mesh, hitArea, transitTrail);
    const moon: OrreryMoonObject = {
      id: definition.id,
      nativeParentId: definition.nativeParentId,
      parentId: definition.nativeParentId,
      nativeOrreryPosition: mesh.position.clone(),
      mesh,
      hitArea,
      orbit,
      transitTrail,
      transitStartPosition: null,
      transitEndPosition: null,
      orbitSpeed: definition.visual.orbitSpeed,
      angle: definition.visual.initialAngle,
    };
    collections.moons.set(definition.id, moon);
    collections.focusMeshes.set(definition.id, mesh);
    collections.raycastTargets.push(hitArea, mesh);
  }
}

export function updateOrreryMoons(
  moons: ReadonlyMap<string, OrreryMoonObject>,
  planetMeshes: ReadonlyMap<string, THREE.Mesh>,
  terraforming: Readonly<Record<string, PlanetTerraformingState>>,
  europaImpacted: boolean,
  selectedBodyId: string | null,
  hiddenBodyOpacity: number,
  isPaused: boolean,
  frameMultiplier: number,
  visibilityOpacity = 1,
  jovianMoonMissions: Readonly<Record<string, JovianMoonMissionState>> = {},
  visualGameYear = 0,
  transitFadeDurationYears = 0.25,
): void {
  if (selectedBodyId === 'sun') {
    for (const moon of moons.values()) {
      moon.mesh.visible = false;
      moon.hitArea.visible = false;
      moon.orbit.visible = false;
      if (moon.transitTrail) moon.transitTrail.visible = false;
    }
    return;
  }
  const selectedMoon = selectedBodyId ? moons.get(selectedBodyId) : undefined;
  const selectedMoonParentId = selectedMoon
    ? findCapturedParent(selectedMoon.id, terraforming) ?? selectedMoon.nativeParentId
    : null;
  for (const moon of moons.values()) {
    const mission = jovianMoonMissions[moon.id];
    const parentId = mission?.status === 'captured' && mission.destinationPlanetId
      ? mission.destinationPlanetId
      : findCapturedParent(moon.id, terraforming) ?? moon.nativeParentId;
    moon.parentId = parentId;
    moon.mesh.userData['parentId'] = parentId;
    const parent = planetMeshes.get(parentId);
    const destroyed = mission?.status === 'destroyed' ||
      (moon.id === 'europa' && europaImpacted && !findCapturedParent(moon.id, terraforming));
    const isSelected = selectedBodyId === moon.id;
    const isParentSelected = selectedBodyId === parentId;
    const isSelectedMoonSystem = selectedMoonParentId === parentId;
    const isInnerSystem = parent !== undefined;
    const baseOpacity = isSelectedMoonSystem || isParentSelected ? 1 : hiddenBodyOpacity;
    const opacity = baseOpacity * visibilityOpacity;
    const visible = !destroyed && (isInnerSystem || isSelected) && opacity > 0;
    moon.mesh.visible = visible;
    moon.hitArea.visible = visible && selectedBodyId === null;
    moon.mesh.material.opacity = opacity;
    moon.orbit.visible = visible && isParentSelected;
    moon.orbit.material.opacity = 0.35 * opacity;
    if (mission?.status === 'in_transit' && mission.destinationPlanetId) {
      const remainingYears = Math.max(0, (mission.arrivalYear ?? visualGameYear) - visualGameYear);
      const transitOpacity = opacity * Math.min(1, remainingYears / transitFadeDurationYears);
      updateTransitMoon(
        moon,
        planetMeshes.get(moon.nativeParentId),
        planetMeshes.get(mission.destinationPlanetId),
        mission.destinationPlanetId,
        mission,
        visualGameYear,
        transitOpacity,
        planetMeshes,
        moons,
      );
      moon.mesh.visible = transitOpacity > 0;
      moon.hitArea.visible = moon.mesh.visible && selectedBodyId === null;
      moon.orbit.visible = false;
      continue;
    }
    moon.transitStartPosition = null;
    moon.transitEndPosition = null;
    if (moon.transitTrail) moon.transitTrail.visible = false;
    if (!parent) {
      moon.mesh.position.copy(moon.nativeOrreryPosition);
      moon.hitArea.position.copy(moon.mesh.position);
      continue;
    }
    if (!isPaused) moon.angle += moon.orbitSpeed * frameMultiplier;
    moon.orbit.position.copy(parent.position);
    const radius = moon.orbit.geometry.parameters.radius as number;
    moonOrbitPosition
      .set(Math.cos(moon.angle) * radius, Math.sin(moon.angle) * radius, 0)
      .applyQuaternion(moon.orbit.quaternion)
      .add(parent.position);
    moon.mesh.position.copy(moonOrbitPosition);
    moon.hitArea.position.copy(moonOrbitPosition);
    if (!isPaused) moon.mesh.rotation.y += moon.orbitSpeed * frameMultiplier * 0.4;
  }
}

export function applyOrreryMoonCarouselPresentation(
  moons: ReadonlyMap<string, OrreryMoonObject>,
  terraforming: Readonly<Record<string, PlanetTerraformingState>>,
  europaImpacted: boolean,
  presentedBodyIds: readonly string[],
): void {
  const presentedIds = new Set(presentedBodyIds);
  for (const moon of moons.values()) {
    if (!presentedIds.has(moon.id)) continue;
    const capturedParent = findCapturedParent(moon.id, terraforming);
    const destroyed = moon.id === 'europa' && europaImpacted && !capturedParent;
    moon.mesh.visible = !destroyed;
    moon.mesh.material.opacity = 1;
    moon.hitArea.visible = false;
    moon.orbit.visible = false;
  }
}

function createHitArea(definition: MoonData): THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial> {
  const radius = Math.max(definition.visual.visualRadius * 1.8, 0.16);
  const material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const hitArea = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 8), material);
  hitArea.name = `${definition.id}-hit-area`;
  hitArea.userData = { bodyId: definition.id, moonId: definition.id };
  return hitArea;
}

function createOrbit(
  definition: MoonData,
  orbitColor: string,
): THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial> {
  const orbit = new THREE.Mesh(
    new THREE.TorusGeometry(definition.visual.orbitRadius, 0.008, 4, 72),
    new THREE.MeshBasicMaterial({ color: orbitColor, transparent: true, opacity: 0.35 }),
  );
  orbit.rotation.x = Math.PI / 2 - definition.visual.inclinationDegrees * DEGREES_TO_RADIANS;
  orbit.name = `${definition.id}-orbit`;
  orbit.visible = false;
  return orbit;
}

function findCapturedParent(
  moonId: string,
  terraforming: Readonly<Record<string, PlanetTerraformingState>>,
): 'mars' | 'venus' | null {
  for (const planetId of ['mars', 'venus'] as const) {
    const state = terraforming[planetId];
    if (state?.stateFlags['capturedMoonId'] === moonId &&
        state.crossPlanetFlagsSet.includes(`moon_captured_${planetId}_orbit`)) return planetId;
  }
  return null;
}
