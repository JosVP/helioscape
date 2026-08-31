import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildSpecialInfrastructure } from './orrery-special-infrastructure-builder';
import { updateSpecialInfrastructure } from './orrery-special-infrastructure-frame';

function preset(
  visualModel:
    | 'equatorial-ring'
    | 'magnetic-umbrella'
    | 'mirror-array'
    | 'shade-array'
    | 'skyhook'
    | 'day-night-regulator'
): OrreryInfrastructurePreset {
  return {
    id: `test-${visualModel}`,
    anchorId: 'mars',
    archetype: 'array',
    activation: { type: 'choice', id: 'active' },
    orbitRadiusFactor: visualModel === 'shade-array' ? 3.8 : 1.8,
    orbitAngleDegrees: 30,
    inclinationDegrees: 12,
    scale: visualModel === 'shade-array' ? 0.4 : 0.2,
    color: '#ccd4d8',
    panelTexture: '/panel.svg',
    visualModel,
    shadeSunwardOrbitFraction: visualModel === 'shade-array' ? 0.75 : undefined,
    dayNightCycleDays: visualModel === 'day-night-regulator' ? 1 : undefined,
    magneticUmbrellaTextures:
      visualModel === 'magnetic-umbrella'
        ? { coil: '/umbrella-coil.svg', core: '/umbrella-core.svg', thruster: '/thruster.svg' }
        : undefined,
    equatorialRingTextures:
      visualModel === 'equatorial-ring'
        ? {
            conductor: '/equatorial-conductor.svg',
            serviceNode: '/service-node.svg',
            radiator: '/radiator.svg',
          }
        : undefined,
  };
}

describe('special orrery infrastructure', () => {
  it('builds a radial skyhook and moves it continuously', () => {
    const config = preset('skyhook');
    const object = buildSpecialInfrastructure(config);
    const planet = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6));
    planet.position.x = 10;
    if (!object) throw new Error('Skyhook was not built');
    updateSpecialInfrastructure(object, config, planet, 2100);
    const start = object.position.clone();
    const startOrientation = object.quaternion.clone();
    updateSpecialInfrastructure(object, config, planet, 2100.25);

    expect(object.position.equals(start)).toBe(false);
    expect(object.quaternion.equals(startOrientation)).toBe(false);
    expect(object.getObjectByName('skyhook-tether')).toBeInstanceOf(THREE.Mesh);
    expect(object.getObjectByName('skyhook-capture-tip')).toBeInstanceOf(THREE.Mesh);
  });

  it('orbits reflective arrays and aims their normal between Sun and planet', () => {
    const config = preset('mirror-array');
    const object = buildSpecialInfrastructure(config);
    const planet = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6));
    planet.position.x = 10;
    if (!object) throw new Error('Mirror array was not built');
    updateSpecialInfrastructure(object, config, planet, 2100);
    const normal = new THREE.Vector3(0, 1, 0).applyQuaternion(object.quaternion);

    expect(object.children.filter((child) => child.name.startsWith('mirror-craft'))).toHaveLength(
      6
    );
    expect(normal.length()).toBeCloseTo(1);
  });

  it('holds a stationary segmented magnetic umbrella coil sunward', () => {
    const config = { ...preset('magnetic-umbrella'), orbitRadiusFactor: 1.9, scale: 0.3 };
    const object = buildSpecialInfrastructure(config);
    const mars = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6));
    mars.position.x = 10;
    if (!object) throw new Error('Magnetic umbrella was not built');
    updateSpecialInfrastructure(object, config, mars, 2100);
    const position = object.position.clone();
    const coil = object.getObjectByName('magnetic-umbrella-coil');
    updateSpecialInfrastructure(object, config, mars, 2100.25);

    expect(object.position.equals(position)).toBe(true);
    expect(object.position.x).toBeLessThan(mars.position.x);
    expect(
      coil?.children.filter((child) => child.name.startsWith('magnetic-coil-segment'))
    ).toHaveLength(8);
    expect(coil?.rotation.x).toBeCloseTo(Math.PI / 2);
    expect(textureSource(coil?.getObjectByName('magnetic-coil-segment-0'))).toContain(
      '/umbrella-coil.svg'
    );
    expect(textureSource(object.getObjectByName('magnetic-hub'))).toContain('/umbrella-core.svg');
    expect(textureSource(object.getObjectByName('magnetic-thruster-left'))).toContain(
      '/thruster.svg'
    );
    expect(object.getObjectByName('magnetic-bow-field')).toBeUndefined();
  });

  it('centres a stationary segmented conductor loop on the Martian equator', () => {
    const config = { ...preset('equatorial-ring'), orbitRadiusFactor: 1.45, scale: 1 };
    const object = buildSpecialInfrastructure(config);
    const mars = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6));
    mars.position.set(10, 0.5, -2);
    if (!object) throw new Error('Equatorial ring was not built');
    updateSpecialInfrastructure(object, config, mars, 2100);
    const position = object.position.clone();
    const orientation = object.quaternion.clone();
    const ring = object.getObjectByName('equatorial-conductor-loop');
    updateSpecialInfrastructure(object, config, mars, 2100.5);

    expect(object.position.equals(mars.position)).toBe(true);
    expect(object.position.equals(position)).toBe(true);
    expect(object.quaternion.equals(orientation)).toBe(true);
    expect(object.scale.x).toBeCloseTo(2.9);
    expect(
      ring?.children.filter((child) => child.name.startsWith('equatorial-conductor-segment'))
    ).toHaveLength(16);
    expect(
      ring?.children.filter((child) => child.name.startsWith('equatorial-service-node'))
    ).toHaveLength(4);
    expect(ring?.rotation.x).toBeCloseTo(Math.PI / 2);
    const segment = ring?.getObjectByName('equatorial-conductor-segment-0') as THREE.Mesh;
    expect((segment.geometry as THREE.TorusGeometry).parameters.tube).toBeLessThanOrEqual(0.02);
    const serviceNode = ring?.getObjectByName('equatorial-service-node-0');
    const serviceSize = new THREE.Box3()
      .setFromObject(serviceNode ?? new THREE.Group())
      .getSize(new THREE.Vector3());
    expect(Math.max(...serviceSize.toArray())).toBeLessThan(0.2);
    expect(textureSource(segment)).toContain('/equatorial-conductor.svg');
    expect(textureSource(serviceNode?.getObjectByName('service-node-body'))).toContain(
      '/service-node.svg'
    );
    expect(textureSource(serviceNode?.getObjectByName('service-node-radiator'))).toContain(
      '/radiator.svg'
    );
  });
});

function textureSource(object: THREE.Object3D | undefined): string {
  if (!(object instanceof THREE.Mesh)) return '';
  const material = object.material as THREE.MeshBasicMaterial;
  return String(material.userData['texturePath'] ?? '');
}
