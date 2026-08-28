import type { ActiveOrreryShipmentDot } from '@app/core/models';
import { GAME_YEAR_DURATION_MS } from '@app/core/config/game-loop.config';
import * as THREE from 'three';
import { ORRERY_ASTEROID_BELT_CONFIG } from './orrery-scene.config';
import type { OrreryMoonObject, OrreryShipmentVisualConfig, OrreryShipmentRenderState } from './orrery-scene.types';
import { resolveTransitArrivalPosition } from './orrery-transit-endpoints';
import {
  buildHohmannTransitCurve,
  applyTransitEasing,
  createGradientTrailMaterial,
  sampleTransitPosition,
  sampleTransitTrail,
  type OrreryTransitCurve,
  updateGradientTrail,
} from './orrery-transit-trajectory';
import { buildDysonPanelFlight, getDysonPanelOpacity, sampleDysonPanelPosition } from './orrery-dyson-panel-flight';
import { updateShipmentIcon } from './orrery-shipment-icons';
import { getTransitSpriteRotation } from './orrery-transit-sprite-rotation';
import { resolveShipmentLaunchPosition } from './orrery-shipment-launch-position';

const TRAIL_SEGMENTS = 24;
const FRAMES_PER_GAME_YEAR = GAME_YEAR_DURATION_MS / (1000 / 60);

export function createOrreryShipmentRenderState(): OrreryShipmentRenderState {
  const group = new THREE.Group();
  group.name = 'orrery-shipments';
  return {
    group,
    trailLines: [],
    dotMeshes: [],
    curves: new Map(),
    dysonPanelFlights: new Map(),
    visualGameYear: null,
    lastAuthoritativeGameYear: null,
  };
}

export function updateOrreryShipments(state: OrreryShipmentRenderState,
  activeDots: readonly ActiveOrreryShipmentDot[], planetMeshes: ReadonlyMap<string, THREE.Mesh>,
  visualGameYear: number, visualConfig: OrreryShipmentVisualConfig,
  camera: THREE.OrthographicCamera | THREE.PerspectiveCamera,
  moons: ReadonlyMap<string, OrreryMoonObject> = new Map()): void {
  ensureShipmentPool(state, activeDots.length, visualConfig);
  const activeDotIds = new Set(activeDots.map((dot) => dot.id));
  for (const id of state.curves.keys()) {
    if (!activeDotIds.has(id)) state.curves.delete(id);
  }
  for (const id of state.dysonPanelFlights.keys()) {
    if (!activeDotIds.has(id)) state.dysonPanelFlights.delete(id);
  }

  for (let index = 0; index < state.trailLines.length; index += 1) {
    const trailLine = state.trailLines[index];
    const dotMesh = state.dotMeshes[index];
    const dot = activeDots[index];
    if (!dot) {
      trailLine.visible = false;
      dotMesh.visible = false;
      continue;
    }

    const originPosition = resolveEndpointPosition(
      dot.originPlanetId, dot.destinationPlanetId, planetMeshes, moons,
    );
    const start = originPosition && resolveShipmentLaunchPosition(
      dot, originPosition, planetMeshes.get(dot.originPlanetId), getShipmentSpriteScale(dot, visualConfig) / 2,
    );
    const end = resolveEndpointPosition(dot.destinationPlanetId, dot.originPlanetId, planetMeshes, moons);
    if (!start || !end) {
      trailLine.visible = false;
      dotMesh.visible = false;
      continue;
    }

    const duration = Math.max(Number.EPSILON, dot.arrivalYear - dot.launchedYear);
    const progress = (visualGameYear - dot.launchedYear) / duration;
    const fade = getShipmentFade(progress, dot.kind);
    const easedProgress = applyTransitEasing(progress, dot.motionEasing);
    const color = resolveShipmentColor(dot.kind, visualConfig);
    const arrivalPosition = resolveTransitArrivalPosition(
      dot.destinationPlanetId, end, dot.arrivalYear - visualGameYear, planetMeshes, moons,
    );
    const isDysonPanel = dot.kind === 'dyson_panel';
    const position = isDysonPanel
      ? sampleDysonPanelPosition(getDysonPanelFlight(state, dot.id, start), easedProgress)
      : sampleTransitPosition(getTransitCurve(state, dot.id, start, arrivalPosition), easedProgress);
    const nextPosition = isDysonPanel
      ? sampleDysonPanelPosition(getDysonPanelFlight(state, dot.id, start), getNextEasedProgress(progress, dot.motionEasing))
      : sampleTransitPosition(getTransitCurve(state, dot.id, start, arrivalPosition), getNextEasedProgress(progress, dot.motionEasing));
    const trailPoints = isDysonPanel
      ? sampleDysonPanelTrail(state, dot.id, start, easedProgress, visualConfig.trailLength)
      : sampleTransitTrail(
        getTransitCurve(state, dot.id, start, arrivalPosition), easedProgress, visualConfig.trailLength, TRAIL_SEGMENTS,
      );
    updateGradientTrail(trailLine, trailPoints);
    trailLine.material.uniforms['uColor']?.value.set(color);
    const opacityUniform = trailLine.material.uniforms['uOpacity'];
    const opacity = isDysonPanel ? getDysonPanelOpacity(progress) : fade;
    if (opacityUniform) opacityUniform.value = visualConfig.trailOpacity * opacity;
    trailLine.visible = progress > 0 && progress < 1;

    dotMesh.position.copy(position);
    dotMesh.scale.setScalar(getShipmentSpriteScale(dot, visualConfig));
    updateShipmentIcon(dotMesh, dot.kind);
    dotMesh.material.color.set('#ffffff');
    dotMesh.material.opacity = opacity;
    dotMesh.material.rotation = getTransitSpriteRotation(position, nextPosition, camera);
    dotMesh.visible = progress >= 0 && progress < 1;
  }
}

function ensureShipmentPool(state: OrreryShipmentRenderState,
  count: number, visualConfig: OrreryShipmentVisualConfig): void {
  while (state.trailLines.length < count) {
    const trailLine = new THREE.Line(
      new THREE.BufferGeometry(),
      createGradientTrailMaterial(visualConfig.trailOpacity),
    );
    trailLine.renderOrder = 7;
    state.group.add(trailLine);
    state.trailLines.push(trailLine);

    const dotMesh = new THREE.Sprite(new THREE.SpriteMaterial({
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }));
    dotMesh.renderOrder = 8;
    state.group.add(dotMesh);
    state.dotMeshes.push(dotMesh);
  }
}

function getNextEasedProgress(progress: number, easing: ActiveOrreryShipmentDot['motionEasing']): number {
  return applyTransitEasing(Math.min(1, progress + 0.001), easing);
}

function buildCurve(start: THREE.Vector3, end: THREE.Vector3): OrreryTransitCurve {
  return buildHohmannTransitCurve(start, end);
}

function getTransitCurve(state: OrreryShipmentRenderState, id: string,
  start: THREE.Vector3, arrivalPosition: THREE.Vector3): OrreryTransitCurve {
  const curve = state.curves.get(id) ?? buildCurve(start, arrivalPosition);
  state.curves.set(id, curve);
  return curve;
}

function getDysonPanelFlight(state: OrreryShipmentRenderState,
  id: string, start: THREE.Vector3) {
  const existingFlight = state.dysonPanelFlights.get(id);
  if (existingFlight) return existingFlight;
  const flight = buildDysonPanelFlight(start);
  state.dysonPanelFlights.set(id, flight);
  return flight;
}

function sampleDysonPanelTrail(state: OrreryShipmentRenderState, id: string,
  start: THREE.Vector3, progress: number, trailFraction: number): THREE.Vector3[] {
  const flight = getDysonPanelFlight(state, id, start);
  const trailStart = Math.max(0, progress - trailFraction);
  return Array.from({ length: TRAIL_SEGMENTS + 1 }, (_, index) =>
    sampleDysonPanelPosition(flight, trailStart + (progress - trailStart) * index / TRAIL_SEGMENTS));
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

function resolveEndpointPosition(endpointId: string,
  fallbackTargetId: string, planetMeshes: ReadonlyMap<string, THREE.Mesh>,
  moons: ReadonlyMap<string, OrreryMoonObject>): THREE.Vector3 | null {
  if (endpointId === 'sun') return new THREE.Vector3();
  const mesh = planetMeshes.get(endpointId);
  if (mesh) return mesh.position.clone();
  const moon = moons.get(endpointId);
  if (moon) return moon.mesh.position.clone();
  if (endpointId !== 'asteroid_belt') return null;
  const anchor = planetMeshes.get(fallbackTargetId);
  const direction = anchor ? anchor.position.clone().setY(0).normalize() : new THREE.Vector3(1, 0, 0);
  return direction.multiplyScalar((ORRERY_ASTEROID_BELT_CONFIG.innerRadius + ORRERY_ASTEROID_BELT_CONFIG.outerRadius) / 2);
}

function resolveShipmentColor(kind: ActiveOrreryShipmentDot['kind'],
  visualConfig: OrreryShipmentVisualConfig): string {
  if (kind === 'ship') return visualConfig.colors.ship;
  if (kind === 'processed_ice' || kind === 'icy_asteroid') return visualConfig.colors.ice;
  if (kind === 'nitrogen') return visualConfig.colors.cargo;
  if (kind === 'materials') return visualConfig.colors.materials;
  if (kind === 'dyson_panel') return visualConfig.colors.ship;
  return visualConfig.colors.cargo;
}

function getShipmentFade(progress: number, kind: ActiveOrreryShipmentDot['kind']): number {
  if (kind === 'cargo') return progress >= 0 && progress < 1 ? 1 : 0;
  if (progress <= 0 || progress >= 1) return 0;
  return Math.min(1, progress / 0.04, (1 - progress) / 0.04);
}

function getShipmentSpriteScale(dot: ActiveOrreryShipmentDot,
  config: OrreryShipmentVisualConfig): number {
  return dot.kind === 'cargo' ? config.dotSizePx / 6 : config.dotSizePx / 4;
}
