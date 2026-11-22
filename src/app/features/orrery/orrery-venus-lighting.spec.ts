import type { EuropaImpactMissionState, OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildOrreryInfrastructure } from './orrery-infrastructure-builder';
import { OrreryInfrastructureController } from './orrery-infrastructure-controller';
import { VENUS_LIGHTING_TRANSITION_MS } from './orrery-venus-lighting-transition';

const PRESET: OrreryInfrastructurePreset = {
  id: 'venus-day-night-mirrors',
  anchorId: 'venus',
  archetype: 'array',
  activation: { type: 'choice', id: 'venus_aa_daynight_mirrors' },
  orbitRadiusFactor: 3,
  orbitAngleDegrees: 0,
  inclinationDegrees: 0,
  scale: 0.4,
  color: '#aaa',
  panelTexture: '/shade.svg',
  visualModel: 'day-night-regulator',
  dayNightVisualPeriodYears: 20,
};

const MISSION: EuropaImpactMissionState = {
  moonId: 'europa', status: 'native' as const, destinationPlanetId: null,
  departureYear: null, arrivalYear: null,
};

describe('Venus regulator lighting', () => {
  it('keeps all of Venus shaded while a cooling mirror is active', () => {
    const coolingPreset: OrreryInfrastructurePreset = {
      ...PRESET,
      id: 'venus-dedicated-shade',
      activation: { type: 'choice', id: 'venus_p1_dedicated_mirror' },
      visualModel: 'shade-array',
      dayNightVisualPeriodYears: undefined,
    };
    const state = buildOrreryInfrastructure([coolingPreset]);
    const venus = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6));
    venus.position.x = 8;
    const active = new OrreryInfrastructureController(state, [coolingPreset], () => true);

    active.update(
      { terraforming: {}, earthFlags: {}, bioPhases: {} },
      new Map([['venus', venus]]),
      new THREE.PerspectiveCamera(),
      2050,
      MISSION,
      ['venus'],
      0
    );

    expect(active.getVenusLightingOverride(0)).toBe(0);
    expect(active.getVenusLightingOverride(10_000)).toBe(0);
  });

  it('uses normal lighting when inactive and whole-planet light/night when active', () => {
    const state = buildOrreryInfrastructure([PRESET]);
    const venus = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6));
    venus.position.x = 8;
    const planets = new Map([['venus', venus]]);
    const snapshot = { terraforming: {}, earthFlags: {}, bioPhases: {} };
    const inactive = new OrreryInfrastructureController(state, [PRESET]);
    inactive.update(snapshot, planets, new THREE.PerspectiveCamera(), 0, MISSION, ['venus'], 0);
    expect(inactive.getVenusLightingOverride(0)).toBe(-1);

    const active = new OrreryInfrastructureController(state, [PRESET], () => true);
    active.update(snapshot, planets, new THREE.PerspectiveCamera(), 0, MISSION, ['venus'], 0);
    expect(active.getVenusLightingOverride(0)).toBe(1);
    active.update(snapshot, planets, new THREE.PerspectiveCamera(), 11, MISSION, ['venus'], 100);
    expect(active.getVenusLightingOverride(100)).toBe(1);
    active.update(snapshot, planets, new THREE.PerspectiveCamera(), 11, MISSION, ['venus'], 600);
    expect(active.getVenusLightingOverride(100 + VENUS_LIGHTING_TRANSITION_MS / 2)).toBeCloseTo(0.5);
    expect(active.getVenusLightingOverride(100 + VENUS_LIGHTING_TRANSITION_MS)).toBe(0);
    active.update(snapshot, planets, new THREE.PerspectiveCamera(), 20, MISSION, ['venus'], 2_000);
    expect(active.getVenusLightingOverride(2_000)).toBe(0);
    expect(active.getVenusLightingOverride(2_000 + VENUS_LIGHTING_TRANSITION_MS)).toBe(1);
  });
});
