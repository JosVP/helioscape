import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildSpecialInfrastructure,
  VENUS_SHADE_COOLING_SUPPORT_ANGLE,
  VENUS_SHADE_DAY_NIGHT_SUPPORT_ANGLE,
} from './orrery-special-infrastructure-builder';
import { updateSpecialInfrastructure } from './orrery-special-infrastructure-frame';

function preset(visualModel: 'shade-array' | 'day-night-regulator'): OrreryInfrastructurePreset {
  return {
    id: `test-${visualModel}`,
    anchorId: 'venus',
    archetype: 'array',
    activation: { type: 'choice', id: 'active' },
    orbitRadiusFactor: visualModel === 'shade-array' ? 3.8 : 1.8,
    orbitAngleDegrees: 30,
    inclinationDegrees: 0,
    scale: visualModel === 'shade-array' ? 0.4 : 0.42,
    color: '#ccd4d8',
    panelTexture: '/panel.svg',
    visualModel,
    shadeSunwardOrbitFraction: visualModel === 'shade-array' ? 0.75 : undefined,
    dayNightCycleDays: visualModel === 'day-night-regulator' ? 1 : undefined,
    dayNightVisualPeriodYears: visualModel === 'day-night-regulator' ? 8 : undefined,
  };
}

describe('Venus shade infrastructure', () => {
  it('keeps the continuous cooling shade and support mirrors aligned in the ecliptic', () => {
    const config = preset('shade-array');
    const object = buildSpecialInfrastructure(config);
    const venus = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6));
    venus.position.x = 8;
    if (!object) throw new Error('Shade was not built');
    updateSpecialInfrastructure(object, config, venus, 2100);

    expect(object.position.x).toBeCloseTo(5.75);
    const supports = ['left', 'right'].map((side) =>
      object.getObjectByName(`shade-support-reflector-${side}`)
    );
    expect(supports.every((support) => support instanceof THREE.Group)).toBe(true);
    expect(supports[0]?.getObjectByName('shade-support-front')).toBeInstanceOf(THREE.Mesh);
    expect(supports[0]?.getObjectByName('shade-support-back')).toBeInstanceOf(THREE.Mesh);
    const supportFront = supports[0]?.getObjectByName('shade-support-front') as THREE.Mesh;
    const supportBack = supports[0]?.getObjectByName('shade-support-back') as THREE.Mesh;
    expect(supportFront.rotation.x).toBe(supportBack.rotation.x);
    expect((supportFront.material as THREE.Material).side).toBe(THREE.FrontSide);
    expect((supportBack.material as THREE.Material).side).toBe(THREE.BackSide);
    expect(Math.abs(supports[0]?.rotation.z ?? 0)).toBeCloseTo(
      VENUS_SHADE_COOLING_SUPPORT_ANGLE
    );
    object.updateMatrixWorld(true);
    const supportMidpoint = supports
      .reduce(
        (sum, support) =>
          sum.add(support?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3()),
        new THREE.Vector3()
      )
      .multiplyScalar(0.5);
    expect(supportMidpoint.length()).toBeGreaterThan(venus.position.length());
    const shadeSize = new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3());
    expect(Math.max(...shadeSize.toArray())).toBeGreaterThan(4.8);

    venus.position.set(0, 0, 8);
    updateSpecialInfrastructure(object, config, venus, 2101);
    object.updateMatrixWorld(true);
    supports.forEach((support) => {
      expect(support?.getWorldPosition(new THREE.Vector3()).y).toBeCloseTo(venus.position.y);
    });
  });

  it('moves the same three mirrors as one stable horizontal orbital formation', () => {
    const config = preset('day-night-regulator');
    const object = buildSpecialInfrastructure(preset('shade-array'));
    const venus = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6));
    venus.position.x = 8;
    if (!object) throw new Error('Venus shade was not built');
    const formation = object.getObjectByName('venus-shade-orbital-formation');
    const mirrors = [
      object.getObjectByName('venus-shade-primary'),
      object.getObjectByName('shade-support-reflector-left'),
      object.getObjectByName('shade-support-reflector-right'),
    ];
    if (!formation || mirrors.some((mirror) => !mirror)) {
      throw new Error('Venus shade formation was incomplete');
    }
    const children = mirrors as THREE.Object3D[];
    expect(formation.children).toHaveLength(children.length);
    children.forEach((child) => expect(child.parent).toBe(formation));
    const childPositions = children.map((child) => child.position.clone());
    const coolingOrientations = children.map((child) => child.quaternion.clone());
    updateSpecialInfrastructure(object, config, venus, 2100);
    const regulationOrientations = children.map((child) => child.quaternion.clone());
    const snapshots = [2100, 2102, 2104].map((year) => {
      updateSpecialInfrastructure(object, config, venus, year);
      return snapshot(object, children);
    });

    for (const current of snapshots) {
      current.positions.forEach((position) => expect(position.y).toBeCloseTo(venus.position.y));
      current.distances.forEach((distance, index) => {
        expect(distance).toBeCloseTo(snapshots[0]?.distances[index] ?? 0);
      });
    }
    const displacements =
      snapshots[0]?.positions.map((position, index) =>
        signedAngle(
          position.clone().sub(venus.position),
          snapshots[1]?.positions[index]?.clone().sub(venus.position) ?? new THREE.Vector3()
        )
      ) ?? [];
    displacements.forEach((angle) => {
      expect(Math.abs(angle)).toBeGreaterThan(0.1);
      expect(Math.abs(angle)).toBeCloseTo(Math.abs(displacements[0] ?? 0));
    });
    children.forEach((child, index) => {
      expect(child.quaternion.equals(regulationOrientations[index] ?? new THREE.Quaternion())).toBe(
        true
      );
    });
    expect(Math.abs(children[1]?.rotation.z ?? 0)).toBeCloseTo(
      VENUS_SHADE_DAY_NIGHT_SUPPORT_ANGLE
    );
    const primaryNormal = new THREE.Vector3(0, -1, 0).applyQuaternion(
      snapshots[1]?.orientations[0] ?? new THREE.Quaternion()
    );
    const towardVenus = venus.position
      .clone()
      .sub(snapshots[1]?.positions[0] ?? new THREE.Vector3())
      .normalize();
    expect(primaryNormal.dot(towardVenus)).toBeCloseTo(1);
    const primaryDirection = (snapshots[1]?.positions[0] ?? new THREE.Vector3())
      .clone()
      .sub(venus.position)
      .normalize();
    expect(
      new THREE.Vector3(0, -1, 0)
        .applyQuaternion(snapshots[1]?.segmentOrientation ?? new THREE.Quaternion())
        .dot(towardVenus)
    ).toBeCloseTo(1);
    snapshots[1]?.positions.slice(1).forEach((position) => {
      expect(position.clone().sub(venus.position).dot(primaryDirection)).toBeLessThan(0);
    });

    updateSpecialInfrastructure(object, config, venus, 2100);
    const before = snapshot(object, children);
    updateSpecialInfrastructure(object, config, venus, 2100.001);
    const after = snapshot(object, children);
    before.positions.forEach((position, index) => {
      expect(position.distanceTo(after.positions[index] ?? position)).toBeLessThan(0.1);
      expect(
        before.orientations[index]?.angleTo(after.orientations[index] ?? new THREE.Quaternion())
      ).toBeLessThan(0.01);
    });

    updateSpecialInfrastructure(object, preset('shade-array'), venus, 2102);
    expect(formation.position.length()).toBeCloseTo(0);
    expect(
      formation.quaternion.angleTo(
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI)
      )
    ).toBeCloseTo(0);
    expect(children[1]?.position.equals(childPositions[1] ?? new THREE.Vector3())).toBe(true);
    expect(children[1]?.quaternion.equals(coolingOrientations[1] ?? new THREE.Quaternion())).toBe(
      true
    );
  });
});

interface FormationSnapshot {
  readonly positions: readonly THREE.Vector3[];
  readonly orientations: readonly THREE.Quaternion[];
  readonly segmentOrientation: THREE.Quaternion | null;
  readonly distances: readonly number[];
}

function snapshot(object: THREE.Group, children: readonly THREE.Object3D[]): FormationSnapshot {
  object.updateMatrixWorld(true);
  const positions = children.map((child) => child.getWorldPosition(new THREE.Vector3()));
  return {
    positions,
    orientations: children.map((child) => child.getWorldQuaternion(new THREE.Quaternion())),
    segmentOrientation:
      children[0]
        ?.getObjectByName('venus-shade-front')
        ?.getWorldQuaternion(new THREE.Quaternion()) ?? null,
    distances: [
      positions[0]?.distanceTo(positions[1] ?? new THREE.Vector3()) ?? 0,
      positions[0]?.distanceTo(positions[2] ?? new THREE.Vector3()) ?? 0,
      positions[1]?.distanceTo(positions[2] ?? new THREE.Vector3()) ?? 0,
    ],
  };
}

function signedAngle(from: THREE.Vector3, to: THREE.Vector3): number {
  return Math.atan2(from.clone().cross(to).y, from.dot(to));
}
