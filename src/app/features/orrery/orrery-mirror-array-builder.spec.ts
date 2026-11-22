import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildMirrorArray } from './orrery-mirror-array-builder';
import { updateSpecialInfrastructure } from './orrery-special-infrastructure-frame';

const TEXTURES = {
  membrane: '/mirror-membrane.svg',
  backing: '/mirror-backing.svg',
  controlBus: '/mirror-control-bus.svg',
} as const;

function preset(anchorId: string): OrreryInfrastructurePreset {
  return {
    id: `${anchorId}-mirrors`,
    anchorId,
    archetype: 'array',
    activation: { type: 'choice', id: 'mirrors' },
    orbitRadiusFactor: 1.7,
    orbitAngleDegrees: 75,
    inclinationDegrees: 20,
    scale: 0.2,
    color: '#dce4e7',
    panelTexture: TEXTURES.membrane,
    visualModel: 'mirror-array',
    mirrorArrayTextures: TEXTURES,
  };
}

describe('orbital mirror array', () => {
  it('builds the same six independently serviceable craft for Mars and Venus', () => {
    const signatures = ['mars', 'venus'].map((planetId) => {
      const object = buildMirrorArray(preset(planetId));
      const craft = object.children.filter((child) => child.name.startsWith('mirror-craft'));
      expect(craft).toHaveLength(6);
      expect(new Set(craft.map((entry) => entry.position.length().toFixed(2))).size).toBe(2);
      const first = craft[0];
      expect(texturePath(first, 'mirror-membrane')).toBe(TEXTURES.membrane);
      expect(texturePath(first, 'mirror-backing')).toBe(TEXTURES.backing);
      expect(texturePath(first, 'mirror-control-bus')).toBe(TEXTURES.controlBus);
      expect(first?.getObjectByName('mirror-trim-thruster-left')).toBeInstanceOf(THREE.Mesh);
      expect(first?.getObjectByName('mirror-trim-thruster-right')).toBeInstanceOf(THREE.Mesh);
      return craft.map((entry) => entry.name);
    });

    expect(signatures[1]).toEqual(signatures[0]);
  });

  it('orbits deterministically and aims the membranes along the reflection bisector', () => {
    const config = preset('venus');
    const object = buildMirrorArray(config);
    const venus = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6));
    venus.position.set(8, 0, 2);
    updateSpecialInfrastructure(object, config, venus, 2100);
    const firstPosition = object.position.clone();
    const normal = new THREE.Vector3(0, 1, 0).applyQuaternion(object.quaternion);
    const expected = object.position
      .clone()
      .negate()
      .normalize()
      .add(venus.position.clone().sub(object.position).normalize())
      .normalize();

    expect(normal.dot(expected)).toBeGreaterThan(0.999);
    updateSpecialInfrastructure(object, config, venus, 2100.25);
    expect(object.position.equals(firstPosition)).toBe(false);
  });
});

function texturePath(group: THREE.Object3D | undefined, name: string): string {
  const object = group?.getObjectByName(name);
  if (!(object instanceof THREE.Mesh)) return '';
  return String((object.material as THREE.Material).userData['texturePath'] ?? '');
}
