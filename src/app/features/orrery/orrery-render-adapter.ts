import type { ActiveOrreryShipmentDot, EuropaImpactMissionState } from '@app/core/models';
import { GAME_YEAR_DURATION_MS } from '@app/core/config/game-loop.config';
import * as THREE from 'three';
import { GameStateService } from '@app/core/services/game-state.service';
import { OrreryShipmentService } from '@app/core/systems/orrery-shipment.service';
import { OrreryCameraController } from './orrery-camera-controller';
import { OrreryFocusFadeController,
  OrreryOpacityTransitionController } from './orrery-focus-visibility';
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
  OrreryShipmentRenderState,
  OrreryShipmentVisualConfig,
  OrreryVisualEffectsConfig,
  PlanetOrreryConfig,
} from './orrery-scene.types';
import type { OrreryAsteroidBelt } from './orrery-asteroid-belt';
import type { OrreryOverviewZoom } from './orrery-overview-camera';
import { ORRERY_BODY_FADE_MS } from './orrery-scene.config';
import type { OrreryDysonSwarm } from './orrery-dyson-swarm';
import type { OrreryInfrastructureController } from './orrery-infrastructure-controller';
import { OrreryColonizationLighting } from './orrery-colonization-lighting';
import type { PocGeographyMap } from '@app/core/models/colonization-geography.model';

export interface OrreryRenderAdapterSource {
  readonly camera: () => THREE.OrthographicCamera | THREE.PerspectiveCamera;
  readonly scene: () => THREE.Scene;
  readonly renderer: () => THREE.WebGLRenderer;
  readonly postProcessing: () => OrreryPostProcessing;
  readonly visualEffectsConfig: () => OrreryVisualEffectsConfig;
  readonly orbitBaseColor: () => string;
  readonly orbitHoverColor: () => string;
  readonly dysonSwarm: () => OrreryDysonSwarm;
  readonly sunGlow: () => OrrerySunGlowObjects | null;
  readonly sunShine: () => OrrerySunShineObjects | null;
  readonly asteroidBelt: () => OrreryAsteroidBelt;
  readonly shipmentRenderState: () => OrreryShipmentRenderState;
  readonly shipmentVisualConfig: () => OrreryShipmentVisualConfig;
  readonly fullDysonSwarm?: () => boolean;
  readonly selectedPlanetId: () => string | null;
  readonly sunFocused?: () => boolean;
  readonly colonizationPlanetId: () => string | null;
  readonly overviewZoom: () => OrreryOverviewZoom;
  readonly focusChanged: (planetId: string | null) => void;
  readonly safeFrame: () => OrrerySafeFrame;
  readonly updateMoonTransitLabels: (
    missions: Readonly<Record<string, EuropaImpactMissionState>>, timestampMs: number,
  ) => void;
  readonly beforeRender: () => void;
  readonly infrastructureController?: () => OrreryInfrastructureController;
  readonly oceanGeography?: () => Readonly<Record<string, PocGeographyMap>>;
}

export class OrreryRenderAdapter {
  private readonly cameraController: OrreryCameraController;
  private readonly focusFadeController = new OrreryFocusFadeController();
  private readonly moonFadeController = new OrreryOpacityTransitionController();
  private readonly colonizationLighting = new OrreryColonizationLighting();
  private presentedFocusId: string | null = null;

  constructor(
    private readonly gameState: GameStateService,
    private readonly shipments: OrreryShipmentService,
    private readonly source: OrreryRenderAdapterSource,
    private readonly interaction: OrreryInteractionController,
    private readonly planetOrbitEntries: [string, PlanetOrreryConfig][],
    private readonly planetCollections: OrreryPlanetCollections,
    private readonly renderVectors: OrreryRenderVectors,
    private readonly rotationClock: PlanetRotationClockService,
  ) {
    this.cameraController = new OrreryCameraController(
      this.source.camera,
      () => this.source.sunFocused?.() ? 'sun' : this.source.selectedPlanetId(),
      this.planetCollections.focusMeshes,
      this.source.safeFrame,
    );
  }

  renderFrame(frameMultiplier: number): void {
    const timestampMs = performance.now();
    const selectedPlanetId = this.source.sunFocused?.() ? 'sun' : this.source.selectedPlanetId();
    const dysonCoverage = this.source.fullDysonSwarm?.() ? 100 : this.gameState.dysonCoveragePercent();
    const currentGameYear = this.gameState.gameYear();
    const gameSpeed = this.gameState.gameSpeed();
    const isPaused = this.gameState.isPaused();
    const europaImpactMission = this.gameState.europaImpactMission();
    const colonizationPlanetId = this.source.colonizationPlanetId();
    const activeShipmentDots = this.shipments.activeShipmentDots();
    const earthFlags = this.gameState.earthFlags();
    const bioPhases = this.gameState.bioPhases();
    const planetsState = this.gameState.planets();
    const terraforming = this.gameState.terraforming();
    const europaImpacted = this.gameState.europaState().impacted;
    const oceanGeography = this.source.oceanGeography?.();
    this.colonizationLighting.update(
      this.planetCollections.planetMaterials, colonizationPlanetId, selectedPlanetId, timestampMs,
    );
    this.interaction.planetRotation.syncMode(colonizationPlanetId, timestampMs);
    renderOrrerySceneFrame({
      isPaused,
      currentGameYear,
      planetsState,
      terraforming,
      oceanGeography,
      earthFlags,
      bioPhases,
      europaImpacted,
      europaImpactMission,
      dysonCoverage,
      frameMultiplier: frameMultiplier * ORRERY_GAME_SPEED_MULTIPLIERS[gameSpeed],
      timestampMs,
      visualElapsedMs: this.rotationClock.sample(timestampMs, isPaused, gameSpeed),
      rotationClock: this.rotationClock,
      planetRotation: this.interaction.planetRotation,
      updateCamera: () => this.cameraController.update(timestampMs, this.source.overviewZoom()),
      beforeRender: this.source.beforeRender,
      camera: this.source.camera(),
      scene: this.source.scene(),
      renderer: this.source.renderer(),
      postProcessing: this.source.postProcessing(),
      visualEffectsConfig: this.source.visualEffectsConfig(),
      hoveredPlanetId: this.interaction.hoveredPlanetId,
      externalHoveredPlanetId: this.interaction.externalHoveredPlanetId,
      selectedPlanetId,
      hiddenBodyOpacity: this.focusFadeController.update(selectedPlanetId, timestampMs),
      moonVisibilityOpacity: this.moonFadeController.update(
        colonizationPlanetId ? 0 : 1,
        timestampMs,
        ORRERY_BODY_FADE_MS,
      ),
      orbitBaseColor: this.source.orbitBaseColor(),
      orbitHoverColor: this.source.orbitHoverColor(),
      dysonSwarm: this.source.dysonSwarm(),
      sunGlow: this.source.sunGlow(),
      sunShine: this.source.sunShine(),
      asteroidBelt: this.source.asteroidBelt(),
      activeShipmentDots,
      shipmentVisualConfig: this.source.shipmentVisualConfig(),
      shipmentRenderState: this.source.shipmentRenderState(),
      planetOrbitEntries: this.planetOrbitEntries,
      planetCollections: this.planetCollections,
      vectors: this.renderVectors,
      moonTransitFadeDurationYears: 500 / (GAME_YEAR_DURATION_MS / gameSpeed),
      infrastructureController: this.source.infrastructureController?.(),
    });
    this.source.updateMoonTransitLabels({ [europaImpactMission.moonId]: europaImpactMission }, timestampMs);
    const focusedId = this.cameraController.isFocusSettled(selectedPlanetId)
      ? selectedPlanetId
      : null;
    if (focusedId !== this.presentedFocusId) {
      this.presentedFocusId = focusedId;
      this.source.focusChanged(focusedId);
    }
  }
}
