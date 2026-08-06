import type { PlanetTerraformingState } from '@app/core/models';
import * as THREE from 'three';
import type { OrreryMoonObject } from './orrery-scene.types';
import { loadOrrerySvgTexture } from './orrery-textures';

const MOON_TEXTURE_PATH = '/assets/svg/planets/textures/moon-surface-placeholder.svg';
const DEGREES_TO_RADIANS = Math.PI / 180;
const moonOrbitPosition = new THREE.Vector3();

interface MoonDefinition {
  readonly id: string;
  readonly targetPlanetId: string;
  readonly radius: number;
  readonly orbitRadius: number;
  readonly orbitSpeed: number;
  readonly inclinationDegrees: number;
  /** Starting phase on the orbit ring; does not control orbital-plane tilt. */
  readonly initialAngle: number;
}

const MOON_DEFINITIONS: readonly MoonDefinition[] = [
  {
    id: 'moon',
    targetPlanetId: 'earth',
    radius: 0.06,
    orbitRadius: 1.35,
    orbitSpeed: 0.008,
    inclinationDegrees: 5.145,
    initialAngle: 0.4,
  },
  {
    id: 'mars-captured-moon',
    targetPlanetId: 'mars',
    radius: 0.17,
    orbitRadius: 1.15,
    orbitSpeed: 0.007,
    inclinationDegrees: 4,
    initialAngle: 2.1,
  },
  {
    id: 'venus-captured-moon',
    targetPlanetId: 'venus',
    radius: 0.17,
    orbitRadius: 1.2,
    orbitSpeed: 0.006,
    inclinationDegrees: 6,
    initialAngle: 4.2,
  },
];

export function buildOrreryMoons(scene: THREE.Scene, moons: Map<string, OrreryMoonObject>): void {
  const texture = loadOrrerySvgTexture(MOON_TEXTURE_PATH, 'moon-surface');
  for (const definition of MOON_DEFINITIONS) {
    const material = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      map: texture,
      transparent: true,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(definition.radius, 24, 24), material);
    mesh.name = definition.id;
    mesh.userData = { moonId: definition.id, targetPlanetId: definition.targetPlanetId };
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(definition.orbitRadius, 0.008, 4, 72),
      new THREE.MeshBasicMaterial({ color: '#8293aa', transparent: true, opacity: 0.35 })
    );
    orbit.rotation.x = Math.PI / 2 - definition.inclinationDegrees * DEGREES_TO_RADIANS;
    orbit.name = `${definition.id}-orbit`;
    orbit.visible = false;
    scene.add(orbit, mesh);
    moons.set(definition.id, {
      id: definition.id,
      targetPlanetId: definition.targetPlanetId,
      mesh,
      orbit,
      orbitSpeed: definition.orbitSpeed,
      angle: definition.initialAngle,
    });
  }
}

export function updateOrreryMoons(
  moons: ReadonlyMap<string, OrreryMoonObject>,
  planetMeshes: ReadonlyMap<string, THREE.Mesh>,
  terraforming: Readonly<Record<string, PlanetTerraformingState>>,
  selectedPlanetId: string | null,
  hiddenBodyOpacity: number,
  isPaused: boolean,
  frameMultiplier: number
): void {
  for (const moon of moons.values()) {
    const planet = planetMeshes.get(moon.targetPlanetId);
    const exists = moon.id === 'moon' || hasCapturedMoon(terraforming, moon.targetPlanetId);
    const opacity = selectedPlanetId === moon.targetPlanetId ? 1 : hiddenBodyOpacity;
    moon.mesh.visible = exists && opacity > 0;
    moon.orbit.visible = false;
    moon.mesh.material.opacity = opacity;
    moon.orbit.material.opacity = 0.35 * opacity;
    if (!planet) continue;
    if (!isPaused) moon.angle += moon.orbitSpeed * frameMultiplier;
    moon.orbit.position.copy(planet.position);
    const radius = moon.orbit.geometry.parameters.radius as number;
    moonOrbitPosition
      .set(Math.cos(moon.angle) * radius, Math.sin(moon.angle) * radius, 0)
      .applyQuaternion(moon.orbit.quaternion)
      .add(planet.position);
    moon.mesh.position.copy(moonOrbitPosition);
    if (!isPaused) moon.mesh.rotation.y += moon.orbitSpeed * frameMultiplier * 0.4;
  }
}

function hasCapturedMoon(
  terraforming: Readonly<Record<string, PlanetTerraformingState>>,
  planetId: string
): boolean {
  const state = terraforming[planetId];
  return state?.crossPlanetFlagsSet.includes(`moon_captured_${planetId}_orbit`) ?? false;
}
