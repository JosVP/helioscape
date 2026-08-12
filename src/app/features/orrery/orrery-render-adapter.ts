import * as THREE from 'three';
import { GameStateService } from '@app/core/services/game-state.service';
import { OrreryCameraController } from './orrery-camera-controller';
import { OrreryFocusFadeController } from './orrery-focus-visibility';
import type { OrreryInteractionController } from './orrery-interaction-controller';
import type { OrreryPlanetCollections } from './orrery-planets';
import type { OrreryPostProcessing } from './orrery-post-processing';
import { renderOrrerySceneFrame, type OrreryRenderVectors } from './orrery-renderer';
import { ORRERY_GAME_SPEED_MULTIPLIERS } from './orrery-scene.config';
import { PlanetRotationClockService } from '@app/shared/rendering/planet-rotation-clock.service';
import type { OrrerySafeFrame } from './orrery-camera-math';
import type {
  OrrerySunGlowObjects,
  OrrerySunShineObjects,
  OrreryVisualEffectsConfig,
  PlanetOrreryConfig,
} from './orrery-scene.types';
import type { OrreryAsteroidBelt } from './orrery-asteroid-belt';
import type { OrreryOverviewZoom } from './orrery-overview-camera';

export interface OrreryRenderAdapterSource {
  readonly camera: () => THREE.OrthographicCamera | THREE.PerspectiveCamera;
  readonly scene: () => THREE.Scene;
  readonly renderer: () => THREE.WebGLRenderer;
  readonly postProcessing: () => OrreryPostProcessing;
  readonly visualEffectsConfig: () => OrreryVisualEffectsConfig;
  readonly orbitBaseColor: () => string;
  readonly orbitHoverColor: () => string;
  readonly dysonMaterial: () => THREE.MeshStandardMaterial;
  readonly sunGlow: () => OrrerySunGlowObjects | null;
  readonly sunShine: () => OrrerySunShineObjects | null;
  readonly asteroidBelt: () => OrreryAsteroidBelt;
  readonly selectedPlanetId: () => string | null;
  readonly overviewZoom: () => OrreryOverviewZoom;
  readonly focusChanged: (planetId: string | null) => void;
  readonly safeFrame: () => OrrerySafeFrame;
}

export class OrreryRenderAdapter {
  private readonly cameraController: OrreryCameraController;
  private readonly focusFadeController = new OrreryFocusFadeController();
  private presentedFocusId: string | null = null;

  constructor(
    private readonly gameState: GameStateService,
    private readonly source: OrreryRenderAdapterSource,
    private readonly interaction: OrreryInteractionController,
    private readonly planetOrbitEntries: [string, PlanetOrreryConfig][],
    private readonly planetCollections: OrreryPlanetCollections,
    private readonly renderVectors: OrreryRenderVectors,
    private readonly rotationClock: PlanetRotationClockService,
  ) {
    this.cameraController = new OrreryCameraController(
      this.source.camera,
      this.source.selectedPlanetId,
      this.planetCollections.focusMeshes,
      this.source.safeFrame,
    );
  }

  renderFrame(frameMultiplier: number): void {
    const timestampMs = performance.now();
    const selectedPlanetId = this.source.selectedPlanetId();
    const gameSpeed = this.gameState.gameSpeed();
    const isPaused = this.gameState.isPaused();
    renderOrrerySceneFrame({
      isPaused,
      planetsState: this.gameState.planets(),
      terraforming: this.gameState.terraforming(),
      europaImpacted: this.gameState.europaState().impacted,
      dysonCoverage: this.gameState.dysonCoveragePercent(),
      frameMultiplier: frameMultiplier * ORRERY_GAME_SPEED_MULTIPLIERS[gameSpeed],
      visualElapsedMs: this.rotationClock.sample(timestampMs, isPaused, gameSpeed),
      rotationClock: this.rotationClock,
      updateCamera: () => this.cameraController.update(timestampMs, this.source.overviewZoom()),
      camera: this.source.camera(),
      scene: this.source.scene(),
      renderer: this.source.renderer(),
      postProcessing: this.source.postProcessing(),
      visualEffectsConfig: this.source.visualEffectsConfig(),
      hoveredPlanetId: this.interaction.hoveredPlanetId,
      externalHoveredPlanetId: this.interaction.externalHoveredPlanetId,
      selectedPlanetId,
      hiddenBodyOpacity: this.focusFadeController.update(selectedPlanetId, timestampMs),
      orbitBaseColor: this.source.orbitBaseColor(),
      orbitHoverColor: this.source.orbitHoverColor(),
      dysonMaterial: this.source.dysonMaterial(),
      sunGlow: this.source.sunGlow(),
      sunShine: this.source.sunShine(),
      asteroidBelt: this.source.asteroidBelt(),
      planetOrbitEntries: this.planetOrbitEntries,
      planetCollections: this.planetCollections,
      vectors: this.renderVectors,
    });
    const focusedId = this.cameraController.isFocusSettled(selectedPlanetId)
      ? selectedPlanetId
      : null;
    if (focusedId !== this.presentedFocusId) {
      this.presentedFocusId = focusedId;
      this.source.focusChanged(focusedId);
    }
  }
}
