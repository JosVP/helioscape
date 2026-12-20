import { signal } from '@angular/core';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { OrreryShipmentService } from '@app/core/systems/orrery-shipment.service';
import { GameStateService } from '@app/core/services/game-state.service';
import type { OrreryInteractionController } from './orrery-interaction-controller';
import { OrreryRenderAdapter, type OrreryRenderAdapterSource } from './orrery-render-adapter';
import { createOrreryPlanetCollections, createOrreryRenderVectors, createOrreryShipmentState } from './orrery-runtime-state';
import {
  DEFAULT_ORRERY_CAMERA_CONFIG,
  DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG,
  ORBIT_SPEED_FACTOR,
  PLANET_ORBITS,
} from './orrery-scene.config';
import { PlanetRotationClockService } from '@app/shared/rendering/planet-rotation-clock.service';
import { FULL_ORRERY_SAFE_FRAME } from './orrery-camera-math';
import type { OrreryAsteroidBelt } from './orrery-asteroid-belt';
import { OrreryPlanetRotationController } from './orrery-planet-rotation-controller';
import { STANDARD_MOTION_DURATION_MS } from '@app/shared/config/motion.config';
import { buildDysonSwarm } from './orrery-dyson-swarm';

describe('OrreryRenderAdapter', () => {
  it('forces full visual Dyson swarm coverage when fullDysonSwarm debug mode is enabled', () => {
    const gameState = {
      gameYear: signal(2033).asReadonly(),
      gameSpeed: signal<1 | 4 | 10 | 25>(1).asReadonly(),
      isPaused: signal(false).asReadonly(),
      planets: signal({}).asReadonly(),
      terraforming: signal({}).asReadonly(),
      earthFlags: signal({}).asReadonly(),
      bioPhases: signal({}).asReadonly(),
      europaState: signal({ impacted: false }).asReadonly(),
      europaImpactMission: signal({ moonId: 'europa' as const, status: 'native' as const,
        destinationPlanetId: null, departureYear: null, arrivalYear: null }).asReadonly(),
      dysonCoveragePercent: signal(0).asReadonly(),
    } as unknown as GameStateService;
    const shipments = {
      activeShipmentDots: signal([]).asReadonly(),
    } as unknown as OrreryShipmentService;
    const camera = new THREE.PerspectiveCamera();
    const scene = new THREE.Scene();
    const dysonSwarm = buildDysonSwarm(scene);
    const render = vi.fn();
    const beforeRender = vi.fn();
    const source: OrreryRenderAdapterSource = {
      camera: () => camera,
      scene: () => scene,
      renderer: () => ({ render } as unknown as THREE.WebGLRenderer),
      postProcessing: () => ({ composer: null, pixelatePass: null, outputPass: null }),
      visualEffectsConfig: () => DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG,
      orbitBaseColor: () => '#ffffff',
      orbitHoverColor: () => '#ffffff',
      dysonSwarm: () => dysonSwarm,
      sunGlow: () => null,
      sunShine: () => null,
      asteroidBelt: createEmptyAsteroidBelt,
      shipmentRenderState: () => createOrreryShipmentState(),
      shipmentVisualConfig: () => ({
        dotSizePx: 4,
        trailOpacity: 0.65,
        trailLength: 0.12,
        colors: { ship: '#fff', ice: '#6cb8ff', materials: '#9ea4ad', cargo: '#78b85a' },
      }),
      fullDysonSwarm: () => true,
      selectedPlanetId: () => null,
      colonizationPlanetId: () => null,
      overviewZoom: () => 'inner',
      focusChanged: vi.fn(),
      safeFrame: () => FULL_ORRERY_SAFE_FRAME,
      updateMoonTransitLabels: vi.fn(),
      beforeRender,
    };
    const interaction = {
      hoveredPlanetId: null,
      externalHoveredPlanetId: null,
      planetRotation: new OrreryPlanetRotationController(),
    } as unknown as OrreryInteractionController;
    const adapter = new OrreryRenderAdapter(
      gameState,
      shipments,
      source,
      interaction,
      [['earth', PLANET_ORBITS['earth']]],
      createOrreryPlanetCollections(),
      createOrreryRenderVectors(),
      new PlanetRotationClockService(),
    );

    adapter.renderFrame(1);

    expect(dysonSwarm.visibleDotCount).toBe(dysonSwarm.maxDotCount);
    expect(beforeRender).toHaveBeenCalledOnce();
    expect(beforeRender.mock.invocationCallOrder[0]).toBeLessThan(render.mock.invocationCallOrder[0]);
  });

  it('uses the configured orrery multiplier at 4× game speed', () => {
    const gameSpeed = signal<1 | 4 | 10 | 25>(1);
    const gameState = {
      gameYear: signal(2033).asReadonly(),
      gameSpeed: gameSpeed.asReadonly(),
      isPaused: signal(false).asReadonly(),
      planets: signal({}).asReadonly(),
      terraforming: signal({}).asReadonly(),
      earthFlags: signal({}).asReadonly(),
      bioPhases: signal({}).asReadonly(),
      europaState: signal({ impacted: false }).asReadonly(),
      europaImpactMission: signal({ moonId: 'europa' as const, status: 'native' as const,
        destinationPlanetId: null, departureYear: null, arrivalYear: null }).asReadonly(),
      dysonCoveragePercent: signal(0).asReadonly(),
    } as unknown as GameStateService;
    const shipments = {
      activeShipmentDots: signal([]).asReadonly(),
    } as unknown as OrreryShipmentService;
    const camera = new THREE.PerspectiveCamera();
    const scene = new THREE.Scene();
    const dysonSwarm = buildDysonSwarm(scene);
    const renderer = { render: vi.fn() } as unknown as THREE.WebGLRenderer;
    const shipmentState = createOrreryShipmentState();
    const source: OrreryRenderAdapterSource = {
      camera: () => camera,
      scene: () => scene,
      renderer: () => renderer,
      postProcessing: () => ({ composer: null, pixelatePass: null, outputPass: null }),
      visualEffectsConfig: () => DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG,
      orbitBaseColor: () => '#ffffff',
      orbitHoverColor: () => '#ffffff',
      dysonSwarm: () => dysonSwarm,
      sunGlow: () => null,
      sunShine: () => null,
      asteroidBelt: createEmptyAsteroidBelt,
      shipmentRenderState: () => shipmentState,
      shipmentVisualConfig: () => ({
        dotSizePx: 4,
        trailOpacity: 0.65,
        trailLength: 0.12,
        colors: { ship: '#fff', ice: '#6cb8ff', materials: '#9ea4ad', cargo: '#78b85a' },
      }),
      selectedPlanetId: () => null,
      colonizationPlanetId: () => null,
      overviewZoom: () => 'inner',
      focusChanged: vi.fn(),
      safeFrame: () => FULL_ORRERY_SAFE_FRAME,
      updateMoonTransitLabels: vi.fn(),
      beforeRender: vi.fn(),
    };
    const interaction = {
      hoveredPlanetId: null,
      externalHoveredPlanetId: null,
      planetRotation: new OrreryPlanetRotationController(),
    } as unknown as OrreryInteractionController;
    const collections = createOrreryPlanetCollections();
    const adapter = new OrreryRenderAdapter(
      gameState,
      shipments,
      source,
      interaction,
      [['earth', PLANET_ORBITS['earth']]],
      collections,
      createOrreryRenderVectors(),
      new PlanetRotationClockService(),
    );

    adapter.renderFrame(1);
    expect(collections.planetAngles.get('earth')).toBeCloseTo(0, 6);

    gameSpeed.set(4);
    adapter.renderFrame(1);
    expect(collections.planetAngles.get('earth')).toBeCloseTo(
      -ORBIT_SPEED_FACTOR * 4 / PLANET_ORBITS['earth'].orbitalPeriod,
      6,
    );
  });
  it('tracks the selected planet after its position updates for the frame', () => {
    const selectedPlanetId = signal<string | null>('venus');
    const gameState = {
      gameYear: signal(2033).asReadonly(),
      gameSpeed: signal<1 | 4 | 10 | 25>(4).asReadonly(),
      isPaused: signal(false).asReadonly(),
      planets: signal({}).asReadonly(),
      terraforming: signal({}).asReadonly(),
      earthFlags: signal({}).asReadonly(),
      bioPhases: signal({}).asReadonly(),
      europaState: signal({ impacted: false }).asReadonly(),
      europaImpactMission: signal({ moonId: 'europa' as const, status: 'native' as const,
        destinationPlanetId: null, departureYear: null, arrivalYear: null }).asReadonly(),
      dysonCoveragePercent: signal(0).asReadonly(),
    } as unknown as GameStateService;
    const shipments = {
      activeShipmentDots: signal([]).asReadonly(),
    } as unknown as OrreryShipmentService;
    const camera = new THREE.PerspectiveCamera(DEFAULT_ORRERY_CAMERA_CONFIG.fov, 1);
    const scene = new THREE.Scene();
    const dysonSwarm = buildDysonSwarm(scene);
    camera.position.set(
      DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.cameraAngle.x,
      DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.cameraAngle.y,
      DEFAULT_ORRERY_CAMERA_CONFIG.innerRing.cameraAngle.z
    );
    camera.updateProjectionMatrix();
    const venus = new THREE.Mesh();
    const projectedPositions: THREE.Vector3[] = [];
    const renderer = {
      render: (): void => {
        projectedPositions.push(venus.position.clone().project(camera));
      },
    } as unknown as THREE.WebGLRenderer;
    const focusChanged = vi.fn();
    const source: OrreryRenderAdapterSource = {
      camera: () => camera,
      scene: () => scene,
      renderer: () => renderer,
      postProcessing: () => ({ composer: null, pixelatePass: null, outputPass: null }),
      visualEffectsConfig: () => DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG,
      orbitBaseColor: () => '#ffffff',
      orbitHoverColor: () => '#ffffff',
      dysonSwarm: () => dysonSwarm,
      sunGlow: () => null,
      sunShine: () => null,
      asteroidBelt: createEmptyAsteroidBelt,
      shipmentRenderState: () => createOrreryShipmentState(),
      shipmentVisualConfig: () => ({
        dotSizePx: 4,
        trailOpacity: 0.65,
        trailLength: 0.12,
        colors: { ship: '#fff', ice: '#6cb8ff', materials: '#9ea4ad', cargo: '#78b85a' },
      }),
      selectedPlanetId: () => selectedPlanetId(),
      colonizationPlanetId: () => null,
      overviewZoom: () => 'inner',
      focusChanged,
      safeFrame: () => FULL_ORRERY_SAFE_FRAME,
      updateMoonTransitLabels: vi.fn(),
      beforeRender: vi.fn(),
    };
    const interaction = {
      hoveredPlanetId: null,
      externalHoveredPlanetId: null,
      planetRotation: new OrreryPlanetRotationController(),
    } as unknown as OrreryInteractionController;
    const collections = createOrreryPlanetCollections();
    collections.planetMeshes.set('venus', venus);
    collections.focusMeshes.set('venus', venus);
    const adapter = new OrreryRenderAdapter(
      gameState,
      shipments,
      source,
      interaction,
      [['venus', PLANET_ORBITS['venus']]],
      collections,
      createOrreryRenderVectors(),
      new PlanetRotationClockService(),
    );
    const now = vi.spyOn(performance, 'now');
    now.mockReturnValueOnce(0);
    adapter.renderFrame(1);
    now.mockReturnValueOnce(STANDARD_MOTION_DURATION_MS);
    adapter.renderFrame(1);
    now.mockReturnValueOnce(STANDARD_MOTION_DURATION_MS + 16);
    adapter.renderFrame(1);
    now.mockRestore();

    expect(projectedPositions[2]?.x).toBeCloseTo(projectedPositions[1]?.x ?? 0, 10);
    expect(projectedPositions[2]?.y).toBeCloseTo(projectedPositions[1]?.y ?? 0, 10);
    expect(focusChanged).toHaveBeenCalledWith('venus');
  });
});

function createEmptyAsteroidBelt(): OrreryAsteroidBelt {
  return { group: new THREE.Group(), materials: [] };
}
