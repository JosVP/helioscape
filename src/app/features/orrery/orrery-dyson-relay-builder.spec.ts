import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildDysonRelay } from './orrery-dyson-relay-builder';
import { updateSpecialInfrastructure } from './orrery-special-infrastructure-frame';

const TEXTURES = {
  receiver: '/receiver.svg',
  core: '/core.svg',
  emitter: '/emitter.svg',
  radiator: '/radiator.svg',
} as const;

function preset(anchorId: string): OrreryInfrastructurePreset {
  return {
    id: `${anchorId}-dyson-relay`,
    anchorId,
    archetype: 'relay',
    activation: { type: 'infrastructure', componentId: 'dyson_energy_relay' },
    orbitRadiusFactor: 2.25,
    orbitAngleDegrees: 90,
    inclinationDegrees: 10,
    relayNightsideAngleDegrees: 32,
    scale: 0.18,
    color: '#e0ad58',
    panelTexture: '/core.svg',
    visualModel: 'dyson-relay',
    dysonRelayTextures: TEXTURES,
  };
}

describe('Dyson relay', () => {
  it('uses the same beam-free active-repeater geometry for Earth, Mars, and Venus', () => {
    const signatures = ['earth', 'mars', 'venus'].map((planetId) => {
      const object = buildDysonRelay(preset(planetId));
      expect(texturePath(object, 'dyson-relay-receiver')).toBe(TEXTURES.receiver);
      expect(texturePath(object, 'dyson-relay-core')).toBe(TEXTURES.core);
      expect(texturePath(object, 'dyson-relay-emitter')).toBe(TEXTURES.emitter);
      expect(texturePath(object, 'dyson-relay-radiator-left')).toBe(TEXTURES.radiator);
      expect(object.children.some((child) => child.name.includes('beam'))).toBe(false);
      return object.children.map((child) => child.name);
    });

    expect(signatures[1]).toEqual(signatures[0]);
    expect(signatures[2]).toEqual(signatures[0]);
  });

  it('holds the relay nightside of the terminator with clear Sun and midnight sightlines', () => {
    const config = preset('earth');
    const object = buildDysonRelay(config);
    const earth = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6));
    earth.position.set(10, 0, 3);
    updateSpecialInfrastructure(object, config, earth, 2100);

    const offset = object.position.clone().sub(earth.position).normalize();
    const planetTowardSun = earth.position.clone().negate().normalize();
    const receiverAxis = new THREE.Vector3(0, 1, 0).applyQuaternion(object.quaternion);
    const emitterMount = object.getObjectByName('dyson-relay-emitter-mount');
    const emitterWorldQuaternion = new THREE.Quaternion();
    emitterMount?.getWorldQuaternion(emitterWorldQuaternion);
    const emitterAxis = new THREE.Vector3(1, 0, 0).applyQuaternion(emitterWorldQuaternion);
    const relayTowardSun = object.position.clone().negate().normalize();
    const towardPlanet = earth.position.clone().sub(object.position).normalize();
    const midnightNormal = planetTowardSun.clone().negate();
    const midnightTarget = earth.position.clone().addScaledVector(midnightNormal, 2);
    const midnightSightline = object.position.clone().sub(midnightTarget).normalize();
    const sunRay = new THREE.Ray(object.position, relayTowardSun);

    expect(offset.dot(planetTowardSun)).toBeCloseTo(-Math.sin(THREE.MathUtils.degToRad(32)), 3);
    expect(sunRay.distanceToPoint(earth.position)).toBeGreaterThan(2);
    expect(midnightSightline.dot(midnightNormal)).toBeGreaterThan(0);
    expect(receiverAxis.dot(relayTowardSun)).toBeGreaterThan(0.999);
    expect(emitterAxis.dot(towardPlanet)).toBeGreaterThan(0.95);
    expect(object.position.distanceTo(earth.position)).toBeCloseTo(4.5);
  });
});

function texturePath(group: THREE.Group, name: string): string {
  const object = group.getObjectByName(name);
  if (!(object instanceof THREE.Mesh)) return '';
  return String((object.material as THREE.Material).userData['texturePath'] ?? '');
}
