import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildMarsLaserConstellation } from './orrery-laser-constellation-builder';
import { updateMarsLaserConstellation } from './orrery-laser-constellation-frame';

const PRESET: OrreryInfrastructurePreset = {
  id: 'mars-laser-arrays',
  anchorId: 'mars',
  archetype: 'array',
  activation: { type: 'choice', id: 'mars_p1_orbital_lasers' },
  orbitRadiusFactor: 1.42,
  orbitAngleDegrees: 0,
  inclinationDegrees: 0,
  scale: 0.09,
  color: '#aaa',
  panelTexture: '/laser.svg',
  laserConstellation: {
    count: 12,
    orbitPeriodYears: 12,
    orbitPlaneInclinationsDegrees: [-55, 0, 55],
    orbitPlanePhaseDegrees: [0, 82.5, 162.5],
    orbitRadiusStepFactor: 0.045,
    textures: {
      panelFront: '/front.svg',
      panelBack: '/back.svg',
      generator: '/generator.svg',
      chassis: '/chassis.svg',
    },
  },
};

describe('Mars laser constellation frame', () => {
  it('tracks Mars smoothly in compact collision-free orbits', () => {
    const config = PRESET.laserConstellation;
    if (!config) throw new Error('Test constellation config missing');
    const resources = buildMarsLaserConstellation(PRESET, config);
    const mars = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6));
    mars.position.x = 10;
    const update = (year: number): void =>
      updateMarsLaserConstellation(resources, PRESET, config, mars, year, true);

    update(2100);
    const start = resources.units[0]?.position.clone();
    update(2100.25);
    const quarter = resources.units[0]?.position.clone();
    const trackedTarget = getBeamTarget(resources.beams[0]);

    expect(quarter?.equals(start ?? new THREE.Vector3())).toBe(false);
    expect(new THREE.Vector3(...trackedTarget).distanceTo(mars.position)).toBeCloseTo(1.98);
    const targetDirection = new THREE.Vector3(...trackedTarget).sub(mars.position).normalize();
    const unitDirection = quarter?.clone().sub(mars.position).normalize();
    expect(targetDirection.dot(unitDirection ?? new THREE.Vector3())).toBeCloseTo(1);
    expect(quarter?.distanceTo(mars.position)).toBeLessThan(3.1);
    expect(resources.units[0]?.scale.x).toBeCloseTo(0.18);
    const glow = resources.beams[0]?.getObjectByName('laser-beam-glow') as THREE.Mesh | undefined;
    const core = resources.beams[0]?.getObjectByName('laser-beam-core') as THREE.Mesh | undefined;
    expect(glow?.scale.x).toBeGreaterThan(core?.scale.x ?? 0);
    expect((glow?.material as THREE.MeshBasicMaterial | undefined)?.opacity).toBe(0.88);
    expect((core?.material as THREE.MeshBasicMaterial | undefined)?.opacity).toBe(1);

    let minimumSeparation = Number.POSITIVE_INFINITY;
    for (let sample = 0; sample < 96; sample += 1) {
      update(2100 + sample / 8);
      for (let first = 0; first < resources.units.length; first += 1) {
        for (let second = first + 1; second < resources.units.length; second += 1) {
          minimumSeparation = Math.min(
            minimumSeparation,
            resources.units[first]?.position.distanceTo(resources.units[second]?.position) ?? 0
          );
        }
      }
    }
    expect(minimumSeparation).toBeGreaterThan(0.55);
  });
});

function getBeamTarget(beam: THREE.Group | undefined): [number, number, number] {
  if (!beam) return [0, 0, 0];
  const length = beam.getObjectByName('laser-beam-glow')?.scale.y ?? 0;
  const target = new THREE.Vector3(0, length * 0.5, 0);
  beam.localToWorld(target);
  return target.toArray();
}
