import type { OrreryInfrastructurePreset, PlanetTerraformingState } from '@app/core/models';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildOrreryInfrastructure } from './orrery-infrastructure-builder';
import { OrreryInfrastructureController } from './orrery-infrastructure-controller';

const PRESETS: readonly OrreryInfrastructurePreset[] = [
  {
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
  },
];

const MARS_STATE = {
  planetId: 'mars',
  currentPhaseId: 'mars_phase_1_warming',
  phaseStartYear: 2030,
  effectivePhaseDuration: 100,
  activeChoiceIds: ['mars_p1_orbital_lasers'],
  activeBoostIds: [],
  activeAlwaysAvailableIds: [],
  venusOpeningDecision: null,
  sliderValues: {},
  pendingPhaseEvent: null,
  firedPhaseEventIds: [],
  crossPlanetFlagsSet: [],
  completedPhaseIds: [],
  completedPhaseYears: {},
  stateFlags: {},
  dysonShadeInTransit: [],
  asteroidDeliveries: [],
  actionDeliveries: [],
  waterLevelKm3: 0, controlledWater: null,
} satisfies PlanetTerraformingState;

function planet(radius: number, x: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 8, 6));
  mesh.position.x = x;
  return mesh;
}

describe('OrreryInfrastructureController', () => {
  it('uses one persistent object for cooling, Dyson shade, and day/night regulation', () => {
    const shadePreset = (id: string, visualModel: 'shade-array' | 'day-night-regulator') => ({
      id,
      anchorId: 'venus',
      archetype: 'array' as const,
      activation: { type: 'choice' as const, id },
      orbitRadiusFactor: 3,
      orbitAngleDegrees: 0,
      inclinationDegrees: 0,
      scale: 0.4,
      color: '#aaa',
      panelTexture: '/shade.svg',
      visualModel,
    });
    const presets = [
      shadePreset('venus-dedicated-shade', 'shade-array'),
      shadePreset('venus-dyson-shade', 'shade-array'),
      shadePreset('venus-day-night-mirrors', 'day-night-regulator'),
    ];
    const state = buildOrreryInfrastructure(presets);

    expect(state.objects.get('venus-dedicated-shade')).toBe(
      state.objects.get('venus-dyson-shade')
    );
    expect(state.objects.get('venus-dedicated-shade')).toBe(
      state.objects.get('venus-day-night-mirrors')
    );
    expect(state.group.children.filter((child) => child.name.includes('venus-dedicated-shade')))
      .toHaveLength(1);
  });

  it('places a separated twelve-unit constellation and changes its targets each game year', () => {
    const state = buildOrreryInfrastructure(PRESETS);
    const controller = new OrreryInfrastructureController(state, PRESETS);
    const mars = planet(2, 10);
    controller.update(
      { terraforming: { mars: MARS_STATE }, earthFlags: {}, bioPhases: {} },
      new Map([['mars', mars]]),
      new THREE.PerspectiveCamera(),
      2100,
      {
        moonId: 'europa',
        status: 'native',
        destinationPlanetId: null,
        departureYear: null,
        arrivalYear: null,
      },
      ['mars']
    );
    expect(state.objects.get('mars-laser-arrays')?.visible).toBe(true);
    expect(state.objects.get('mars-laser-arrays')?.position.toArray()).toEqual([0, 0, 0]);
    expect(state.objects.get('mars-laser-arrays')?.scale.toArray()).toEqual([1, 1, 1]);
    expect(state.laserConstellation?.units).toHaveLength(12);
    expect(state.laserConstellation?.beams).toHaveLength(12);
    expect(state.laserConstellation?.beams.every((beam) => beam.visible)).toBe(true);
    const positions = state.laserConstellation?.units.map((unit) =>
      unit.position.toArray().join(',')
    );
    expect(new Set(positions).size).toBe(12);
    const firstPosition = state.laserConstellation?.units[0]?.position.clone();
    expect(state.laserConstellation?.units[0]?.getObjectByName('laser-panel')).toBeInstanceOf(
      THREE.Mesh
    );
    expect(getBeamStart(state.laserConstellation?.beams[0])).not.toEqual(
      state.laserConstellation?.units[0]?.position.toArray()
    );
    const firstTarget = getBeamTarget(state.laserConstellation?.beams[0]);
    controller.update(
      { terraforming: { mars: MARS_STATE }, earthFlags: {}, bioPhases: {} },
      new Map([['mars', mars]]),
      new THREE.PerspectiveCamera(),
      2101,
      {
        moonId: 'europa',
        status: 'native',
        destinationPlanetId: null,
        departureYear: null,
        arrivalYear: null,
      },
      null
    );
    expect(getBeamTarget(state.laserConstellation?.beams[0])).not.toEqual(firstTarget);
    expect(
      state.laserConstellation?.units[0]?.position.equals(firstPosition ?? new THREE.Vector3())
    ).toBe(false);
  });

  it('follows Venus and fades the Europa debris halo from mission arrival year', () => {
    const state = buildOrreryInfrastructure([]);
    const controller = new OrreryInfrastructureController(state, []);
    const venus = planet(3, 7);
    controller.update(
      { terraforming: {}, earthFlags: {}, bioPhases: {} },
      new Map([['venus', venus]]),
      new THREE.PerspectiveCamera(),
      2175,
      {
        moonId: 'europa',
        status: 'destroyed',
        destinationPlanetId: 'venus',
        departureYear: 2040,
        arrivalYear: 2100,
      },
      ['venus']
    );
    expect(state.debrisHalo.visible).toBe(true);
    expect(state.debrisHalo.position.x).toBe(7);
    expect(state.debrisHalo.material.opacity).toBeCloseTo(0.21);
  });

  it('hides infrastructure and debris when their anchor is not presented', () => {
    const state = buildOrreryInfrastructure(PRESETS);
    const controller = new OrreryInfrastructureController(state, PRESETS);
    controller.update(
      { terraforming: { mars: MARS_STATE }, earthFlags: {}, bioPhases: {} },
      new Map([
        ['mars', planet(2, 10)],
        ['venus', planet(3, 7)],
      ]),
      new THREE.PerspectiveCamera(),
      2175,
      {
        moonId: 'europa',
        status: 'destroyed',
        destinationPlanetId: 'venus',
        departureYear: 2040,
        arrivalYear: 2100,
      },
      ['venus']
    );
    expect(state.objects.get('mars-laser-arrays')?.visible).toBe(false);
    expect(state.laserConstellation?.beams.every((beam) => !beam.visible)).toBe(true);
    expect(state.debrisHalo.visible).toBe(true);
  });

  it('forces configured infrastructure and laser beams without gameplay activation', () => {
    const state = buildOrreryInfrastructure(PRESETS);
    const controller = new OrreryInfrastructureController(
      state,
      PRESETS,
      (presetId) => presetId === 'mars-laser-arrays'
    );
    controller.update(
      { terraforming: {}, earthFlags: {}, bioPhases: {} },
      new Map([['mars', planet(2, 10)]]),
      new THREE.PerspectiveCamera(),
      2100,
      {
        moonId: 'europa',
        status: 'native',
        destinationPlanetId: null,
        departureYear: null,
        arrivalYear: null,
      },
      ['mars']
    );

    expect(state.objects.get('mars-laser-arrays')?.visible).toBe(true);
    expect(state.laserConstellation?.beams.every((beam) => beam.visible)).toBe(true);
  });
});

function getBeamTarget(beam: THREE.Group | undefined): readonly number[] {
  if (!beam) return [];
  const length = beam.getObjectByName('laser-beam-glow')?.scale.y ?? 0;
  return beam.localToWorld(new THREE.Vector3(0, length * 0.5, 0)).toArray();
}

function getBeamStart(beam: THREE.Group | undefined): readonly number[] {
  if (!beam) return [];
  const length = beam.getObjectByName('laser-beam-glow')?.scale.y ?? 0;
  return beam.localToWorld(new THREE.Vector3(0, -length * 0.5, 0)).toArray();
}
