import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildSpecialInfrastructure,
  VENUS_SHADE_COOLING_SUPPORT_INWARD_OFFSET,
  VENUS_SHADE_DAY_NIGHT_SUPPORT_INWARD_OFFSET,
} from './orrery-special-infrastructure-builder';
import { updateSpecialInfrastructure } from './orrery-special-infrastructure-frame';
import {
  getVenusShadeRelativePhase,
  VENUS_SHADE_DAY_HOURS,
  VENUS_SHADE_NIGHT_HOURS,
  VENUS_SHADE_TRANSIT_HOURS,
} from './orrery-venus-shade-frame';

const CYCLE_HOURS = VENUS_SHADE_DAY_HOURS + VENUS_SHADE_NIGHT_HOURS;

function progressAtHour(hour: number): number {
  return hour / CYCLE_HOURS;
}

describe('Venus shade day/night cycle', () => {
  it('holds behind Venus during the 16-hour day period', () => {
    const start = getVenusShadeRelativePhase(progressAtHour(0));
    const midpoint = getVenusShadeRelativePhase(
      progressAtHour((VENUS_SHADE_DAY_HOURS - VENUS_SHADE_TRANSIT_HOURS) / 2)
    );
    const end = getVenusShadeRelativePhase(
      progressAtHour(VENUS_SHADE_DAY_HOURS - VENUS_SHADE_TRANSIT_HOURS)
    );

    expect(start).toBeCloseTo(Math.PI);
    expect(midpoint).toBeCloseTo(Math.PI);
    expect(end).toBeCloseTo(Math.PI);
  });

  it('holds in front of Venus during the 8-hour night period', () => {
    const start = getVenusShadeRelativePhase(progressAtHour(VENUS_SHADE_DAY_HOURS));
    const midpoint = getVenusShadeRelativePhase(
      progressAtHour((VENUS_SHADE_DAY_HOURS + CYCLE_HOURS - VENUS_SHADE_TRANSIT_HOURS) / 2)
    );
    const end = getVenusShadeRelativePhase(progressAtHour(CYCLE_HOURS - VENUS_SHADE_TRANSIT_HOURS));

    expect(start).toBeCloseTo(Math.PI * 2);
    expect(midpoint).toBeCloseTo(Math.PI * 2);
    expect(end).toBeCloseTo(Math.PI * 2);
  });

  it('uses smooth forward transfers and loops without a position discontinuity', () => {
    const duskMidpoint = getVenusShadeRelativePhase(
      progressAtHour(VENUS_SHADE_DAY_HOURS - VENUS_SHADE_TRANSIT_HOURS / 2)
    );
    const dawnMidpoint = getVenusShadeRelativePhase(
      progressAtHour(CYCLE_HOURS - VENUS_SHADE_TRANSIT_HOURS / 2)
    );

    expect(duskMidpoint).toBeCloseTo(Math.PI * 1.5);
    expect(dawnMidpoint).toBeCloseTo(Math.PI * 2.5);
    expect(Math.cos(getVenusShadeRelativePhase(0))).toBeCloseTo(
      Math.cos(getVenusShadeRelativePhase(1))
    );
    expect(Math.sin(getVenusShadeRelativePhase(0))).toBeCloseTo(
      Math.sin(getVenusShadeRelativePhase(1))
    );
  });

  it('eases in and out while moving forward during each transition', () => {
    const duskStart = VENUS_SHADE_DAY_HOURS - VENUS_SHADE_TRANSIT_HOURS;
    const duskPhases = [0, 0.1, 0.5, 0.9, 1].map((fraction) =>
      getVenusShadeRelativePhase(progressAtHour(duskStart + fraction * VENUS_SHADE_TRANSIT_HOURS))
    );

    duskPhases.slice(1).forEach((phase, index) => {
      expect(phase).toBeGreaterThan(duskPhases[index] ?? phase);
    });
    expect((duskPhases[1] ?? 0) - (duskPhases[0] ?? 0)).toBeLessThan(
      (duskPhases[2] ?? 0) - (duskPhases[1] ?? 0)
    );
    expect((duskPhases[4] ?? 0) - (duskPhases[3] ?? 0)).toBeLessThan(
      (duskPhases[3] ?? 0) - (duskPhases[2] ?? 0)
    );
  });

  it('tracks the Sun line without changing Venus orbit position', () => {
    const config: OrreryInfrastructurePreset = {
      id: 'test-day-night-cycle',
      anchorId: 'venus',
      archetype: 'array',
      activation: { type: 'choice', id: 'active' },
      orbitRadiusFactor: 3,
      orbitAngleDegrees: 0,
      inclinationDegrees: 0,
      scale: 0.4,
      color: '#ccd4d8',
      panelTexture: '/panel.svg',
      visualModel: 'day-night-regulator',
      dayNightCycleDays: 1,
      dayNightVisualPeriodYears: 8,
    };
    const object = buildSpecialInfrastructure(config);
    const venus = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6));
    const primary = object?.getObjectByName('venus-shade-primary');
    if (!object || !primary) throw new Error('Venus shade was not built');

    venus.position.set(8, 0, 0);
    const dayMidpointYear =
      (8 * (VENUS_SHADE_DAY_HOURS - VENUS_SHADE_TRANSIT_HOURS)) / (CYCLE_HOURS * 2);
    updateSpecialInfrastructure(object, config, venus, dayMidpointYear);
    expect(radialDirection(primary, venus).dot(sunwardDirection(venus))).toBeCloseTo(-1);
    expect(venus.position.toArray()).toEqual([8, 0, 0]);

    venus.position.set(0, 0, 8);
    const nightMidpointHour = (VENUS_SHADE_DAY_HOURS + CYCLE_HOURS - VENUS_SHADE_TRANSIT_HOURS) / 2;
    const nightYear = (8 * nightMidpointHour) / CYCLE_HOURS;
    updateSpecialInfrastructure(object, config, venus, nightYear);
    expect(radialDirection(primary, venus).dot(sunwardDirection(venus))).toBeCloseTo(1);
    expect(venus.position.toArray()).toEqual([0, 0, 8]);
  });

  it('uses separate support depths and moves clockwise during transfer', () => {
    const config: OrreryInfrastructurePreset = {
      id: 'test-day-night-direction', anchorId: 'venus', archetype: 'array',
      activation: { type: 'choice', id: 'active' }, orbitRadiusFactor: 3,
      orbitAngleDegrees: 0, inclinationDegrees: 0, scale: 0.4, color: '#ccd4d8',
      panelTexture: '/panel.svg', visualModel: 'day-night-regulator',
      dayNightVisualPeriodYears: 8,
    };
    const object = buildSpecialInfrastructure(config);
    const venus = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6));
    const support = object?.getObjectByName('shade-support-reflector-left');
    const primary = object?.getObjectByName('venus-shade-primary');
    if (!object || !support || !primary) throw new Error('Venus shade was not built');
    venus.position.set(8, 0, 0);

    updateSpecialInfrastructure(object, config, venus, 0);
    expect(support.position.y).toBe(VENUS_SHADE_DAY_NIGHT_SUPPORT_INWARD_OFFSET);
    const duskMidpointYear =
      (8 * (VENUS_SHADE_DAY_HOURS - VENUS_SHADE_TRANSIT_HOURS / 2)) / CYCLE_HOURS;
    updateSpecialInfrastructure(object, config, venus, duskMidpointYear);
    expect(primary.getWorldPosition(new THREE.Vector3()).z).toBeLessThan(0);

    updateSpecialInfrastructure(
      object,
      { ...config, visualModel: 'shade-array', shadeSunwardOrbitFraction: 0.75 },
      venus,
      0
    );
    expect(support.position.y).toBe(VENUS_SHADE_COOLING_SUPPORT_INWARD_OFFSET);
  });
});

function radialDirection(primary: THREE.Object3D, venus: THREE.Mesh): THREE.Vector3 {
  primary.parent?.parent?.updateMatrixWorld(true);
  return primary.getWorldPosition(new THREE.Vector3()).sub(venus.position).normalize();
}

function sunwardDirection(venus: THREE.Mesh): THREE.Vector3 {
  return venus.position.clone().negate().normalize();
}
