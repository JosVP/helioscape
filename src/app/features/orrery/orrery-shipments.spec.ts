import type { ActiveOrreryShipmentDot } from '@app/core/models';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { OrreryShipmentVisualConfig } from './orrery-scene.types';
import {
  createOrreryShipmentRenderState,
  updateOrreryShipments,
  updateOrreryShipmentVisualGameYear,
} from './orrery-shipments';
import { findMostRecentOpenLaunchYear } from '@app/core/systems/orrery-shipment-launch-window';
import {
  getHohmannTransferDurationYears,
  getVisualOrbitAngleRadians,
} from '@app/core/systems/orrery-shipment-physics';
import { ORRERY_SHIPMENT_ORBIT_DEFINITIONS, PLANET_ORBITS } from './orrery-scene.config';

const VISUAL_CONFIG: OrreryShipmentVisualConfig = {
  dotSizePx: 7,
  trailOpacity: 0.65,
  trailLength: 0.12,
  colors: { ship: '#fff', ice: '#6cf', materials: '#999', cargo: '#7b5' },
};

  const CAMERA = createTransitCamera();

const SHIPMENT: ActiveOrreryShipmentDot = {
  id: 'cargo:earth:mars:2033',
  routeId: 'cargo:earth:mars',
  kind: 'cargo',
  originPlanetId: 'earth',
  destinationPlanetId: 'mars',
  propulsionMode: 'chemical',
  launchWindowPolicy: 'earth_inner_worlds',
  launchedYear: 2033,
  arrivalYear: 2043,
  progress: 0.5,
  motionEasing: 'linear',
  arrivalPolicy: 'predicted',
};

describe('orrery shipments', () => {
  it('renders only a short trail behind one enlarged SVG shipment icon', () => {
    const state = createOrreryShipmentRenderState();
    const planets = new Map<string, THREE.Mesh>([
      ['earth', createPlanet(11, 0)],
      ['mars', createPlanet(-15.8, 0)],
    ]);

    updateOrreryShipments(state, [SHIPMENT], planets, 2038, VISUAL_CONFIG, CAMERA);

    const trail = state.trailLines[0];
    const dot = state.dotMeshes[0];
    const positions = trail?.geometry.getAttribute('position');
    const opacity = trail?.geometry.getAttribute('aTrailOpacity');
    const firstTrailPoint = new THREE.Vector3().fromBufferAttribute(positions, 0);

    expect(trail?.visible).toBe(true);
    expect(positions.count).toBe(25);
    expect(opacity.getX(0)).toBe(0);
    expect(opacity.getX(opacity.count - 1)).toBe(1);
    expect(firstTrailPoint.distanceTo(planets.get('earth')?.position ?? new THREE.Vector3()))
      .toBeGreaterThan(1);
    expect(dot).toBeInstanceOf(THREE.Sprite);
    expect(dot?.material.map?.name).toBe('shipment-cargo-icon-svg-texture');
    expect(dot?.visible).toBe(true);
    expect(dot?.scale.x).toBeCloseTo(7 / 6);
  });

  it('does not restart a completed shipment', () => {
    const state = createOrreryShipmentRenderState();
    const planets = new Map<string, THREE.Mesh>([
      ['earth', createPlanet(11, 0)],
      ['mars', createPlanet(-15.8, 0)],
    ]);

    updateOrreryShipments(state, [SHIPMENT], planets, 2043, VISUAL_CONFIG, CAMERA);
    updateOrreryShipments(state, [SHIPMENT], planets, 2044, VISUAL_CONFIG, CAMERA);

    expect(state.dotMeshes[0]?.visible).toBe(false);
    expect(state.trailLines[0]?.visible).toBe(false);
  });

  it('shows cargo at the Earth-side launch point without a delayed fade-in', () => {
    const state = createOrreryShipmentRenderState();
    const planets = new Map<string, THREE.Mesh>([
      ['earth', createPlanet(11, 0)],
      ['mars', createPlanet(-15.8, 0)],
    ]);

    updateOrreryShipments(state, [SHIPMENT], planets, 2033, VISUAL_CONFIG, CAMERA);

    expect(state.dotMeshes[0]?.visible).toBe(true);
    expect(state.dotMeshes[0]?.material.opacity).toBe(1);
  });

  it('keeps a Mercury launch route stable when Mercury moves', () => {
    const state = createOrreryShipmentRenderState();
    const mercury = createPlanet(6, 0);
    const venus = createPlanet(-10, 0);
    const planets = new Map<string, THREE.Mesh>([['mercury', mercury], ['venus', venus]]);
    const shipment: ActiveOrreryShipmentDot = {
      ...SHIPMENT,
      id: 'mercury-fleet:europa',
      originPlanetId: 'mercury',
      destinationPlanetId: 'venus',
      kind: 'materials',
      launchWindowPolicy: 'none',
    };

    updateOrreryShipments(state, [shipment], planets, 2038, VISUAL_CONFIG, CAMERA);
    const initialPosition = state.dotMeshes[0].position.clone();
    mercury.position.set(20, 0, -20);
    venus.position.set(-20, 0, 20);
    updateOrreryShipments(state, [shipment], planets, 2038, VISUAL_CONFIG, CAMERA);

    expect(state.dotMeshes[0].position.distanceTo(initialPosition)).toBeCloseTo(0, 6);
  });

  it('keeps the Earth-to-Mercury mission path fixed after launch', () => {
    const state = createOrreryShipmentRenderState();
    const mercury = createPlanet(5, 0);
    const planets = new Map<string, THREE.Mesh>([['earth', createPlanet(11, 0)], ['mercury', mercury]]);
    const shipment: ActiveOrreryShipmentDot = {
      ...SHIPMENT,
      id: 'mission:earth:mercury',
      originPlanetId: 'earth',
      destinationPlanetId: 'mercury',
      motionEasing: 'linear',
      arrivalPolicy: 'predicted',
    };

    mercury.position.set(-4, 0, 3);
    updateOrreryShipments(state, [shipment], planets, 2038, VISUAL_CONFIG, CAMERA);
    const initialPosition = state.dotMeshes[0].position.clone();
    mercury.position.set(4, 0, -3);
    planets.get('earth')?.position.set(-11, 0, 0);
    updateOrreryShipments(state, [shipment], planets, 2038, VISUAL_CONFIG, CAMERA);

    expect(state.dotMeshes[0].position.distanceTo(initialPosition)).toBeCloseTo(0, 6);
  });

  it('reaches Mars at its configured game-year position', () => {
    const launchYear = findMostRecentOpenLaunchYear(
      'cargo:earth:mars', 'mars', 2100, 100, ORRERY_SHIPMENT_ORBIT_DEFINITIONS,
    );
    expect(launchYear).not.toBeNull();
    const launchedYear = launchYear ?? 0;
    const duration = getHohmannTransferDurationYears(
      ORRERY_SHIPMENT_ORBIT_DEFINITIONS, 'earth', 'mars',
    );
    const arrivalYear = launchedYear + duration;
    const earthAngle = getVisualOrbitAngleRadians(
      ORRERY_SHIPMENT_ORBIT_DEFINITIONS, 'earth', arrivalYear,
    );
    const marsAngle = getVisualOrbitAngleRadians(
      ORRERY_SHIPMENT_ORBIT_DEFINITIONS, 'mars', arrivalYear,
    );
    const planets = new Map<string, THREE.Mesh>([
      ['earth', createOrbitingPlanet(PLANET_ORBITS['earth'].orreryRadius, earthAngle)],
      ['mars', createOrbitingPlanet(PLANET_ORBITS['mars'].orreryRadius, marsAngle)],
    ]);
    const shipment = { ...SHIPMENT, launchedYear, arrivalYear };
    const state = createOrreryShipmentRenderState();

    updateOrreryShipments(state, [shipment], planets, arrivalYear, VISUAL_CONFIG, CAMERA);

    expect(state.dotMeshes[0]?.position.distanceTo(planets.get('mars')?.position ?? new THREE.Vector3()))
      .toBeCloseTo(0, 5);
  });

  it('keeps fractional progress continuous across ticks and speed changes', () => {
    const state = createOrreryShipmentRenderState();
    expect(updateOrreryShipmentVisualGameYear(state, 2033, 1, false)).toBe(2033);
    const normalSpeedYear = updateOrreryShipmentVisualGameYear(state, 2033, 1, false);
    const fastSpeedYear = updateOrreryShipmentVisualGameYear(state, 2033, 4, false);
    const nextTickYear = updateOrreryShipmentVisualGameYear(state, 2034, 4, false);

    expect(fastSpeedYear - normalSpeedYear).toBeCloseTo(4 / 120, 6);
    expect(nextTickYear).toBeGreaterThan(2034);
  });

  it('renders processed ice, icy asteroids, and nitrogen as distinct shipment icons', () => {
    const state = createOrreryShipmentRenderState();
    const planets = new Map<string, THREE.Mesh>([
      ['ganymede', createPlanet(20, 0)],
      ['asteroid_belt', createPlanet(16, 0)],
      ['venus', createPlanet(10, 0)],
      ['mars', createPlanet(-12, 0)],
    ]);
    const shipments: ActiveOrreryShipmentDot[] = [
      { ...SHIPMENT, id: 'processed', routeId: 'processed-ice:ganymede:mars',
        kind: 'processed_ice', originPlanetId: 'ganymede', launchWindowPolicy: 'none' },
      { ...SHIPMENT, id: 'asteroid', routeId: 'icy-asteroid:asteroid-belt:mars',
        kind: 'icy_asteroid', originPlanetId: 'asteroid_belt', launchWindowPolicy: 'none' },
      { ...SHIPMENT, id: 'nitrogen', routeId: 'nitrogen:venus:mars',
        kind: 'nitrogen', originPlanetId: 'venus', launchWindowPolicy: 'none' },
    ];

    updateOrreryShipments(state, shipments, planets, 2038, VISUAL_CONFIG, CAMERA);

    expect(state.dotMeshes.map((dot) => dot.material.map?.name)).toEqual([
      'shipment-processed_ice-icon-svg-texture',
      'shipment-icy_asteroid-icon-svg-texture',
      'shipment-nitrogen-icon-svg-texture',
    ]);
    expect(state.dotMeshes[2]?.material.map?.name).not.toContain('cloud');
  });
});

function createPlanet(x: number, z: number): THREE.Mesh {
  const mesh = new THREE.Mesh();
  mesh.position.set(x, 0, z);
  return mesh;
}

function createOrbitingPlanet(radius: number, angle: number): THREE.Mesh {
  return createPlanet(Math.cos(angle) * radius, Math.sin(angle) * radius);
}

function createTransitCamera(): THREE.OrthographicCamera {
  const camera = new THREE.OrthographicCamera(-20, 20, 20, -20, 0.1, 100);
  camera.position.set(0, 20, 0);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  return camera;
}
