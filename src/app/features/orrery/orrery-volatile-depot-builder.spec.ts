import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildSpecialInfrastructure } from './orrery-special-infrastructure-builder';
import { updateSpecialInfrastructure } from './orrery-special-infrastructure-frame';

const PRESET: OrreryInfrastructurePreset = {
  id: 'venus-tank-depot',
  anchorId: 'venus',
  archetype: 'tank-depot',
  activation: { type: 'choice', id: 'venus_p2_co2_tank_depot' },
  orbitRadiusFactor: 2.6,
  orbitAngleDegrees: 350,
  inclinationDegrees: -10,
  scale: 0.12,
  axialSpinRotationsPerGameYear: 0.01,
  color: '#91a6ad',
  panelTexture: '/logistics-panel.svg',
  visualModel: 'volatile-depot',
  volatileDepotTextures: {
    structure: '/volatile-depot-structure.svg',
    hub: '/volatile-depot-hub.svg',
    co2Canister: '/volatile-depot-co2.svg',
    nitrogenCanister: '/volatile-depot-nitrogen.svg',
    radiator: '/volatile-depot-radiator.svg',
  },
};

const SKYHOOK_PRESET: OrreryInfrastructurePreset = {
  ...PRESET,
  id: 'venus-skyhook',
  archetype: 'station',
  orbitRadiusFactor: 1.8,
  scale: 0.2,
  visualModel: 'skyhook',
};

describe('Venus volatile depot', () => {
  it('routes to a dedicated working-inventory model with distinct tank classes', () => {
    const object = buildSpecialInfrastructure(PRESET);
    if (!object) throw new Error('Volatile depot was not built');

    expect(object.userData['visualModel']).toBe('volatile-depot');
    const co2Canisters = namedChildren(object, 'volatile-depot-co2-canister-');
    const nitrogenCanisters = namedChildren(object, 'volatile-depot-nitrogen-canister-');
    expect(co2Canisters).toHaveLength(2);
    expect(nitrogenCanisters).toHaveLength(6);
    expect((co2Canisters[0] as THREE.Mesh).geometry).toBe(
      (nitrogenCanisters[0] as THREE.Mesh).geometry
    );
    expect(texturePath(co2Canisters[0])).toBe('/volatile-depot-co2.svg');
    expect(texturePath(nitrogenCanisters[0])).toBe('/volatile-depot-nitrogen.svg');
    expect(texturePath(object.getObjectByName('volatile-depot-transfer-hub'))).toBe(
      '/volatile-depot-hub.svg'
    );
    expect(texturePath(object.getObjectByName('radiator-panel'))).toBe(
      '/volatile-depot-radiator.svg'
    );
    expect(namedChildren(object, 'volatile-depot-radiator-')).toHaveLength(2);
    expect(object.getObjectByName('depot-handling-arm')).toBeInstanceOf(THREE.Group);
  });

  it('holds its relay-relative slot and applies configured linear axial spin', () => {
    const object = buildSpecialInfrastructure(PRESET);
    const venus = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6));
    venus.position.x = 10;
    if (!object) throw new Error('Volatile depot was not built');
    updateSpecialInfrastructure(object, PRESET, venus, 2100);
    const startPosition = object.position.clone();
    const towardPlanet = venus.position.clone().sub(object.position).normalize();
    const forward = new THREE.Vector3(1, 0, 0).applyQuaternion(object.quaternion);
    const expectedUp = new THREE.Vector3(0, 1, 0).projectOnPlane(towardPlanet).normalize();
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(object.quaternion);
    const startOrientation = object.quaternion.clone();
    const assembly = object.getObjectByName('volatile-depot-assembly');
    const startAssemblyRotation = assembly?.rotation.x;
    updateSpecialInfrastructure(object, PRESET, venus, 2110);

    expect(object.position.equals(startPosition)).toBe(true);
    expect(forward.angleTo(towardPlanet)).toBeCloseTo(0);
    expect(up.angleTo(expectedUp)).toBeCloseTo(0);
    expect(object.quaternion.equals(startOrientation)).toBe(true);
    expect(assembly?.rotation.x).toBeCloseTo(
      (startAssemblyRotation ?? 0) + Math.PI * 2 * 0.1
    );
  });

  it('places relay, skyhook, and depot in distinct triangle slots around Venus', () => {
    const depot = buildSpecialInfrastructure(PRESET);
    const skyhook = buildSpecialInfrastructure(SKYHOOK_PRESET);
    const relayPreset: OrreryInfrastructurePreset = {
      ...PRESET,
      id: 'venus-dyson-relay',
      orbitRadiusFactor: 2.25,
      inclinationDegrees: 10,
      relayNightsideAngleDegrees: 32,
      visualModel: 'dyson-relay',
    };
    const relay = buildSpecialInfrastructure(relayPreset);
    const venus = new THREE.Mesh(new THREE.SphereGeometry(2, 16, 12));
    venus.position.x = 10;
    if (!depot || !skyhook || !relay) throw new Error('Venus infrastructure was not built');

    updateSpecialInfrastructure(depot, PRESET, venus, 2100);
    updateSpecialInfrastructure(skyhook, SKYHOOK_PRESET, venus, 2100);
    updateSpecialInfrastructure(relay, relayPreset, venus, 2100);
    const depotDirection = depot.position.clone().sub(venus.position).normalize();
    const skyhookDirection = skyhook.position.clone().sub(venus.position).normalize();
    const relayDirection = relay.position.clone().sub(venus.position).normalize();

    expect(relayDirection.angleTo(skyhookDirection)).toBeCloseTo((Math.PI * 2) / 3);
    expect(relayDirection.angleTo(depotDirection)).toBeCloseTo((Math.PI * 2) / 3);
    expect(skyhookDirection.angleTo(depotDirection)).toBeCloseTo((Math.PI * 2) / 3);
    expect(meshesIntersect(depot, skyhook)).toBe(false);
    expect(meshesIntersect(depot, relay)).toBe(false);
    expect(meshesIntersect(skyhook, relay)).toBe(false);
  });
});

function namedChildren(root: THREE.Object3D, prefix: string): THREE.Object3D[] {
  const matches: THREE.Object3D[] = [];
  root.traverse((child) => {
    if (child.name.startsWith(prefix)) matches.push(child);
  });
  return matches;
}

function texturePath(object: THREE.Object3D | undefined): string {
  if (!(object instanceof THREE.Mesh)) return '';
  return String((object.material as THREE.Material).userData['texturePath'] ?? '');
}

function meshesIntersect(first: THREE.Object3D, second: THREE.Object3D): boolean {
  const firstBounds = meshBounds(first);
  const secondBounds = meshBounds(second);
  return firstBounds.some((left) =>
    secondBounds.some((right) =>
      left.center.distanceTo(right.center) < left.radius + right.radius
    )
  );
}

function meshBounds(root: THREE.Object3D): THREE.Sphere[] {
  root.updateMatrixWorld(true);
  const bounds: THREE.Sphere[] = [];
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.geometry.computeBoundingSphere();
    const sphere = child.geometry.boundingSphere?.clone();
    if (sphere) bounds.push(sphere.applyMatrix4(child.matrixWorld));
  });
  return bounds;
}
