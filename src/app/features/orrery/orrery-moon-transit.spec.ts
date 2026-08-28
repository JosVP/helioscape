import type { JovianMoonMissionState } from '@app/core/models';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { updateTransitMoon } from './orrery-moon-transit';
import { predictTransitDestination } from './orrery-transit-endpoints';
import type { OrreryMoonObject } from './orrery-scene.types';

describe('updateTransitMoon', () => {
  it('targets Europa at the radius-aware Venus limb for prograde spin', () => {
    const jupiter = new THREE.Mesh();
    jupiter.position.set(22.5, 0, 0);
    const venus = new THREE.Mesh(new THREE.SphereGeometry(0.6));
    venus.position.set(8, 0, 0);
    const moon = makeMoon();
    const planets = new Map([['jupiter', jupiter], ['venus', venus]]);
    const moons = new Map([['europa', moon]]);
    const mission: JovianMoonMissionState = {
      moonId: 'europa',
      status: 'in_transit',
      destinationPlanetId: 'venus',
      outcome: 'impact',
      departureYear: 2033,
      arrivalYear: 2043,
    };

    updateTransitMoon(moon, jupiter, venus, 'venus', mission, 2038, 1, planets, moons);

    const arrivalCenter = predictTransitDestination('venus', venus.position, 5);
    const impactOffset = moon.transitEndPosition?.clone().sub(arrivalCenter);
    const progradeVelocity = new THREE.Vector3(arrivalCenter.z, 0, -arrivalCenter.x).normalize();

    expect(impactOffset?.length()).toBeCloseTo(0.7);
    expect(impactOffset?.clone().cross(progradeVelocity).y).toBeGreaterThan(0);
  });
});

function makeMoon(): OrreryMoonObject {
  return {
    id: 'europa',
    nativeParentId: 'jupiter',
    parentId: 'jupiter',
    nativeOrreryPosition: new THREE.Vector3(),
    mesh: new THREE.Mesh(new THREE.SphereGeometry(0.1), new THREE.MeshBasicMaterial()),
    hitArea: new THREE.Mesh(new THREE.SphereGeometry(0.2), new THREE.MeshBasicMaterial()),
    orbit: new THREE.Mesh(
      new THREE.TorusGeometry(1.8, 0.008, 4, 72),
      new THREE.MeshBasicMaterial(),
    ),
    transitTrail: new THREE.Line(new THREE.BufferGeometry(), new THREE.ShaderMaterial()),
    transitStartPosition: null,
    transitEndPosition: null,
    orbitSpeed: 0.008,
    rotationSpeed: 0.008,
    axialTiltDegrees: 0,
    angle: 0.4,
    rotationAngle: 0,
  };
}
