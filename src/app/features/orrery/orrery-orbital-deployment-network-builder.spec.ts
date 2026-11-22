import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildSpecialInfrastructure } from './orrery-special-infrastructure-builder';
import { updateSpecialInfrastructure } from './orrery-special-infrastructure-frame';

const PRESET: OrreryInfrastructurePreset = {
  id: 'venus-orbital-deployment-network',
  anchorId: 'venus',
  archetype: 'relay',
  activation: { type: 'bio', field: 'odnBuilt', activePhaseIndexes: [3] },
  orbitRadiusFactor: 3.4,
  orbitAngleDegrees: 130,
  inclinationDegrees: -18,
  scale: 0.14,
  color: '#9dc2cf',
  panelTexture: '/logistics.svg',
  visualModel: 'orbital-deployment-network',
  orbitalDeploymentNetwork: {
    hubOrbitRadiusFactor: 2.9,
    hubOrbitPeriodYears: 75,
    hubPlaneInclinationDegrees: 25,
    hubPlaneLongitudeDegrees: 20,
    hubPhaseDegrees: 15,
    satelliteOrbitRadiusFactor: 2.7,
    satelliteOrbitPeriodYears: 10,
    satellitePlaneInclinationsDegrees: [0, 45, 90, -45],
    satellitePlaneLongitudeDegrees: [0, 50, 100, 150],
    satellitePhaseDegrees: [65, 145, 225, 305],
    satelliteOrbitRadiusStepFactor: 0.04,
    textures: {
      structure: '/odn-structure.svg',
      hub: '/odn-hub.svg',
      satellite: '/odn-satellite.svg',
      payload: '/odn-payload.svg',
      aperture: '/odn-aperture.svg',
    },
  },
};

describe('Venus Orbital Deployment Network', () => {
  it('builds a textured hub, four dispenser satellites, payload racks, and links', () => {
    const object = buildSpecialInfrastructure(PRESET);
    if (!object) throw new Error('ODN was not built');
    expect(object.userData['visualModel']).toBe('orbital-deployment-network');
    expect(object.getObjectByName('odn-command-hub')).toBeInstanceOf(THREE.Group);
    expect(named(object, 'odn-dispenser-satellite-')).toHaveLength(4);
    expect(named(object, 'odn-network-link-')).toHaveLength(4);
    expect(named(object, 'odn-payload-rack')).toHaveLength(4);
    expect(named(object, 'odn-deployment-aperture')).toHaveLength(4);
    expect(texturePath(object.getObjectByName('odn-hub-body'))).toBe('/odn-hub.svg');
    expect(texturePath(object.getObjectByName('odn-payload-rack'))).toBe('/odn-payload.svg');
  });

  it('orbits units in distinct planes and keeps deployment apertures facing Venus', () => {
    const object = buildSpecialInfrastructure(PRESET);
    const venus = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 8));
    venus.position.set(10, 0, -3);
    if (!object) throw new Error('ODN was not built');
    updateSpecialInfrastructure(object, PRESET, venus, 2100);
    const hub = object.getObjectByName('odn-command-hub');
    const satellites = named(object, 'odn-dispenser-satellite-');
    const hubStartPosition = hub?.position.clone();
    const startPositions = satellites.map((unit) => unit.position.clone());
    expect(object.position.equals(venus.position)).toBe(true);
    expect(new Set(satellites.map((unit) => unit.position.y.toFixed(4))).size).toBeGreaterThan(2);
    expect(satellites.every(facesOrigin)).toBe(true);
    expect(hub && facesOrigin(hub)).toBe(true);
    satellites.forEach((satellite, index) => {
      const link = object.getObjectByName(`odn-network-link-${index}`) as THREE.Line;
      const positions = link.geometry.getAttribute('position');
      expect(positions.count).toBe(17);
      expect(vectorAt(positions, 0).distanceTo(hub?.position ?? new THREE.Vector3())).toBeLessThan(0.0001);
      expect(vectorAt(positions, positions.count - 1).distanceTo(satellite.position)).toBeLessThan(0.0001);
      expect(link.material).toBeInstanceOf(THREE.LineDashedMaterial);
    });
    updateSpecialInfrastructure(object, PRESET, venus, 2105);
    expect(satellites.every((unit, index) => !unit.position.equals(startPositions[index]))).toBe(true);
    updateSpecialInfrastructure(object, PRESET, venus, 2110);
    expect(satellites.every((unit, index) => unit.position.distanceTo(startPositions[index]) < 0.0001)).toBe(true);
    expect(hub?.position.distanceTo(hubStartPosition ?? new THREE.Vector3())).toBeGreaterThan(1);
  });

  it('stays clear of the Venus relay, skyhook, and volatile depot for a full orbit', () => {
    const network = buildSpecialInfrastructure(PRESET);
    const neighbours = [
      neighbourPreset('venus-dyson-relay', 'dyson-relay', 2.25, 0.18),
      neighbourPreset('venus-skyhook', 'skyhook', 1.8, 0.2),
      neighbourPreset('venus-tank-depot', 'volatile-depot', 2.6, 0.13),
    ].map((preset) => ({ preset, object: buildSpecialInfrastructure(preset) }));
    const venus = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 8));
    venus.position.x = 10;
    if (!network || neighbours.some(({ object }) => !object)) {
      throw new Error('Venus infrastructure was not built');
    }

    for (let year = 2100; year <= 2175; year += 1) {
      updateSpecialInfrastructure(network, PRESET, venus, year);
      neighbours.forEach(({ preset, object }) => {
        if (!object) return;
        updateSpecialInfrastructure(object, preset, venus, year);
        expect(
          meshesIntersect(network, object),
          `ODN intersects ${preset.id} at year ${year}`
        ).toBe(false);
      });
    }
  });
});

function neighbourPreset(
  id: string,
  visualModel: 'dyson-relay' | 'skyhook' | 'volatile-depot',
  orbitRadiusFactor: number,
  scale: number
): OrreryInfrastructurePreset {
  return {
    ...PRESET,
    id,
    archetype: 'station',
    orbitRadiusFactor,
    scale,
    visualModel,
    inclinationDegrees: 10,
    relayNightsideAngleDegrees: 32,
    orbitalDeploymentNetwork: undefined,
  };
}

function named(root: THREE.Object3D, prefix: string): THREE.Object3D[] {
  const matches: THREE.Object3D[] = [];
  root.traverse((child) => {
    if (child.name.startsWith(prefix)) matches.push(child);
  });
  return matches;
}

function facesOrigin(object: THREE.Object3D): boolean {
  const forward = new THREE.Vector3(1, 0, 0).applyQuaternion(object.quaternion);
  return forward.angleTo(object.position.clone().negate().normalize()) < 0.0001;
}

function vectorAt(attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, index: number): THREE.Vector3 {
  return new THREE.Vector3().fromBufferAttribute(attribute, index);
}

function texturePath(object: THREE.Object3D | undefined): string {
  if (!(object instanceof THREE.Mesh)) return '';
  return String((object.material as THREE.Material).userData['texturePath'] ?? '');
}

function meshesIntersect(first: THREE.Object3D, second: THREE.Object3D): boolean {
  return meshBounds(first).some((left) =>
    meshBounds(second).some((right) =>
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
