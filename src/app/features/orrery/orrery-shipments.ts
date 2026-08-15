import type { ActiveOrreryShipmentDot } from '@app/core/models';
import { GAME_YEAR_DURATION_MS } from '@app/core/config/game-loop.config';
import { ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR } from '@app/core/systems/orrery-shipment-scheduling.config';
import * as THREE from 'three';
import {
  ORRERY_ASTEROID_BELT_CONFIG,
  ORRERY_SHIPMENT_ORBIT_DEFINITIONS,
} from './orrery-scene.config';
import type { OrreryShipmentVisualConfig, OrreryShipmentRenderState } from './orrery-scene.types';
import {
  buildOrbitalShipmentCurve,
  buildShipmentCurve,
  sampleShipmentCurve,
  sampleShipmentTrailPoints,
  type ShipmentCurve,
} from './orrery-shipment-curve';

const TRAIL_SEGMENTS = 8;
const FRAMES_PER_GAME_YEAR = GAME_YEAR_DURATION_MS / (1000 / 60);

export function createOrreryShipmentRenderState(): OrreryShipmentRenderState {
  return {
    group: new THREE.Group(),
    trailLines: [],
    dotMeshes: [],
    visualGameYear: null,
    lastAuthoritativeGameYear: null,
  };
}

export function updateOrreryShipments(state: OrreryShipmentRenderState,
  activeDots: readonly ActiveOrreryShipmentDot[], planetMeshes: ReadonlyMap<string, THREE.Mesh>,
  visualGameYear: number, visualConfig: OrreryShipmentVisualConfig): void {
  ensureShipmentPool(state, activeDots.length, visualConfig);

  for (let index = 0; index < state.trailLines.length; index += 1) {
    const trailLine = state.trailLines[index];
    const dotMesh = state.dotMeshes[index];
    const dot = activeDots[index];
    if (!dot) {
      trailLine.visible = false;
      dotMesh.visible = false;
      continue;
    }

    const start = resolveEndpointPosition(dot.originPlanetId, dot.destinationPlanetId, planetMeshes);
    const end = resolveEndpointPosition(dot.destinationPlanetId, dot.originPlanetId, planetMeshes);
    if (!start || !end) {
      trailLine.visible = false;
      dotMesh.visible = false;
      continue;
    }

    const duration = Math.max(Number.EPSILON, dot.arrivalYear - dot.launchedYear);
    const progress = (visualGameYear - dot.launchedYear) / duration;
    const fade = getShipmentFade(progress);
    const color = resolveShipmentColor(dot.kind, visualConfig);
    const curve = buildCurve(dot, start, end, visualGameYear);

    trailLine.geometry.setFromPoints(sampleShipmentTrailPoints(
      curve, progress, visualConfig.trailLength, TRAIL_SEGMENTS,
    ));
    trailLine.geometry.setAttribute('aTrailOpacity', buildTrailOpacityAttribute(TRAIL_SEGMENTS));
    trailLine.material.uniforms['uColor']?.value.set(color);
    const opacityUniform = trailLine.material.uniforms['uOpacity'];
    if (opacityUniform) opacityUniform.value = visualConfig.trailOpacity * fade;
    trailLine.visible = progress > 0 && progress < 1;

    dotMesh.position.copy(sampleShipmentCurve(curve, progress));
    dotMesh.scale.setScalar(visualConfig.dotSizePx / 4);
    dotMesh.material.color.set(color);
    dotMesh.material.opacity = fade;
    dotMesh.visible = progress >= 0 && progress < 1;
  }
}

function ensureShipmentPool(state: OrreryShipmentRenderState,
  count: number, visualConfig: OrreryShipmentVisualConfig): void {
  while (state.trailLines.length < count) {
    const trailLine = new THREE.Line(
      new THREE.BufferGeometry(),
      createTrailMaterial(visualConfig.trailOpacity),
    );
    trailLine.renderOrder = 7;
    state.group.add(trailLine);
    state.trailLines.push(trailLine);

    const dotMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 12),
      new THREE.MeshBasicMaterial({ transparent: true }),
    );
    dotMesh.renderOrder = 8;
    state.group.add(dotMesh);
    state.dotMeshes.push(dotMesh);
  }
}

function buildCurve(dot: ActiveOrreryShipmentDot, start: THREE.Vector3,
  end: THREE.Vector3, visualGameYear: number): ShipmentCurve {
  if (dot.launchWindowPolicy !== 'earth_inner_worlds' ||
  !isInnerOrbitId(dot.originPlanetId) || !isInnerOrbitId(dot.destinationPlanetId)) {
    return buildShipmentCurve(start, end, 0.24);
  }
  const elapsedYears = Math.max(0, visualGameYear - dot.launchedYear);
  const remainingYears = Math.max(0, dot.arrivalYear - visualGameYear);
  const launchAngle = getAngle(start) + getAngularRate(dot.originPlanetId) * elapsedYears;
  const arrivalAngle = getAngle(end) - getAngularRate(dot.destinationPlanetId) * remainingYears;
  return buildOrbitalShipmentCurve(start.length(), end.length(), launchAngle, arrivalAngle);
}

function getAngularRate(planetId: keyof typeof ORRERY_SHIPMENT_ORBIT_DEFINITIONS): number {
  return ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR /
    ORRERY_SHIPMENT_ORBIT_DEFINITIONS[planetId].orbitalPeriodYears;
}

function getAngle(position: THREE.Vector3): number {
  return Math.atan2(position.z, position.x);
}

export function updateOrreryShipmentVisualGameYear(state: OrreryShipmentRenderState, currentGameYear: number,
  frameMultiplier: number, isPaused: boolean): number {
  const previousAuthoritativeYear = state.lastAuthoritativeGameYear;
  const didLoadDifferentYear = previousAuthoritativeYear !== null &&
    Math.abs(currentGameYear - previousAuthoritativeYear) > 1;
  if (state.visualGameYear === null || didLoadDifferentYear) {
    state.visualGameYear = currentGameYear;
  } else {
    state.visualGameYear = Math.max(state.visualGameYear, currentGameYear);
    if (!isPaused) state.visualGameYear += frameMultiplier / FRAMES_PER_GAME_YEAR;
  }
  state.lastAuthoritativeGameYear = currentGameYear;
  return state.visualGameYear;
}

function isInnerOrbitId(id: string): id is keyof typeof ORRERY_SHIPMENT_ORBIT_DEFINITIONS {
  return id in ORRERY_SHIPMENT_ORBIT_DEFINITIONS;
}

function buildTrailOpacityAttribute(segmentCount: number): THREE.Float32BufferAttribute {
  return new THREE.Float32BufferAttribute(
    Array.from({ length: segmentCount + 1 }, (_, index) => index / segmentCount),
    1,
  );
}

function createTrailMaterial(opacity: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color() },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      attribute float aTrailOpacity;
      varying float vTrailOpacity;
      void main() {
        vTrailOpacity = aTrailOpacity;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vTrailOpacity;
      void main() {
        gl_FragColor = vec4(uColor, uOpacity * vTrailOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
}

function resolveEndpointPosition(endpointId: string,
  fallbackTargetId: string, planetMeshes: ReadonlyMap<string, THREE.Mesh>): THREE.Vector3 | null {
  const mesh = planetMeshes.get(endpointId);
  if (mesh) return mesh.position.clone();
  if (endpointId !== 'asteroid_belt') return null;
  const anchor = planetMeshes.get(fallbackTargetId);
  const direction = anchor ? anchor.position.clone().setY(0).normalize() : new THREE.Vector3(1, 0, 0);
  return direction.multiplyScalar((ORRERY_ASTEROID_BELT_CONFIG.innerRadius + ORRERY_ASTEROID_BELT_CONFIG.outerRadius) / 2);
}

function resolveShipmentColor(kind: ActiveOrreryShipmentDot['kind'],
  visualConfig: OrreryShipmentVisualConfig): string {
  if (kind === 'ship') return visualConfig.colors.ship;
  if (kind === 'ice') return visualConfig.colors.ice;
  if (kind === 'materials') return visualConfig.colors.materials;
  return visualConfig.colors.cargo;
}

function getShipmentFade(progress: number): number {
  if (progress <= 0 || progress >= 1) return 0;
  return Math.min(1, progress / 0.04, (1 - progress) / 0.04);
}
