import { signal } from '@angular/core';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { GameStateService } from '@app/core/services/game-state.service';
import type { OrreryInteractionController } from './orrery-interaction-controller';
import { OrreryRenderAdapter, type OrreryRenderAdapterSource } from './orrery-render-adapter';
import { createOrreryPlanetCollections, createOrreryRenderVectors } from './orrery-runtime-state';
import {
  DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG,
  ORBIT_SPEED_FACTOR,
  PLANET_ORBITS,
} from './orrery-scene.config';

describe('OrreryRenderAdapter', () => {
  it('uses the configured orrery multiplier at 4× game speed', () => {
    const gameSpeed = signal<1 | 4>(1);
    const gameState = {
      gameSpeed: gameSpeed.asReadonly(),
      isPaused: signal(false).asReadonly(),
      planets: signal({}).asReadonly(),
      terraforming: signal({}).asReadonly(),
      dysonCoveragePercent: signal(0).asReadonly(),
    } as unknown as GameStateService;
    const camera = new THREE.PerspectiveCamera();
    const scene = new THREE.Scene();
    const renderer = { render: vi.fn() } as unknown as THREE.WebGLRenderer;
    const source: OrreryRenderAdapterSource = {
      camera: () => camera,
      scene: () => scene,
      renderer: () => renderer,
      postProcessing: () => ({ composer: null, pixelatePass: null, outputPass: null }),
      visualEffectsConfig: () => DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG,
      orbitBaseColor: () => '#ffffff',
      orbitHoverColor: () => '#ffffff',
      dysonMaterial: () => new THREE.MeshStandardMaterial(),
      sunGlow: () => null,
      sunShine: () => null,
      selectedPlanetId: () => null,
    };
    const interaction = {
      hoveredPlanetId: null,
      externalHoveredPlanetId: null,
    } as unknown as OrreryInteractionController;
    const collections = createOrreryPlanetCollections();
    const adapter = new OrreryRenderAdapter(
      gameState,
      source,
      interaction,
      [['earth', PLANET_ORBITS['earth']]],
      collections,
      createOrreryRenderVectors()
    );

    adapter.renderFrame(1);
    expect(collections.planetAngles.get('earth')).toBeCloseTo(-ORBIT_SPEED_FACTOR);

    collections.planetAngles.set('earth', 0);
    gameSpeed.set(4);
    adapter.renderFrame(1);
    expect(collections.planetAngles.get('earth')).toBeCloseTo(-ORBIT_SPEED_FACTOR * 2);
  });
});
