import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  inject,
  input,
  output,
} from '@angular/core';
import * as THREE from 'three';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { OrreryShipmentService } from '@app/core/systems/orrery-shipment.service';
import { ORRERY_SHIPMENT_ORBITS } from '@app/core/systems/orrery-shipment-scheduling.config';
import { OrreryAnimationController } from './orrery-animation-controller';
import {
  DEFAULT_ORRERY_SHIPMENT_VISUAL_CONFIG,
  createOrreryCanvasHandlers,
  subscribeToOrreryHoverSync,
} from './orrery-component.helpers';
import {
  addOrreryCanvasListeners,
  createOrreryObservers,
  removeOrreryCanvasListeners,
} from './orrery-dom';
import { buildOrreryPlanets, clearOrreryPlanetCollections } from './orrery-planets';
import { OrrerySuggestionInteractionController } from './orrery-suggestion-interaction-controller';
import { buildOrreryMoons } from './orrery-moons';
import type { OrreryAsteroidBelt } from './orrery-asteroid-belt';
import type { OrreryDysonSwarm } from './orrery-dyson-swarm';
import type { OrrerySunObjects } from './orrery-sun.builder';
import {
  createOrreryPostProcessing,
  disposeOrreryPostProcessing,
  type OrreryPostProcessing,
} from './orrery-post-processing';
import { OrreryRenderAdapter } from './orrery-render-adapter';
import {
  createOrreryPlanetCollections,
  createOrreryRenderVectors,
  createOrreryShipmentState,
} from './orrery-runtime-state';
import {
  DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG,
  ORRERY_SHIPMENT_ORBIT_DEFINITIONS,
  PLANET_ORBITS,
  isVisibleOrreryPlanetId,
} from './orrery-scene.config';
import {
  buildAsteroidBelt,
  buildSun,
  buildSunGlow,
  buildSunShine,
  createCamera,
  createLights,
  createRenderer,
  disposeScene,
  updateCameraAspect,
} from './orrery-scene.builder';
import type {
  OrreryBackdropPalette,
  OrrerySunGlowObjects,
  OrrerySunShineObjects,
  OrreryShipmentVisualConfig,
  OrreryVisualEffectsConfig,
} from './orrery-scene.types';
import {
  readColonizationSurfacePalette,
  readOrreryBackdropPalette,
  readOrreryShipmentVisualConfig,
  readOrreryViewportInsets,
  readOrreryVisualEffectsConfig,
} from './orrery-style-config';
import { PlanetRotationClockService } from '@app/shared/rendering/planet-rotation-clock.service';
import {
  FULL_ORRERY_SAFE_FRAME,
  resolveOrrerySafeFrame,
  type OrrerySafeFrame,
} from './orrery-camera-math';
import type { OrreryOverviewZoom } from './orrery-overview-camera';
import { ColonizationMarkerLayerComponent } from './colonization-marker-layer.component';
import { OrreryColonizationMarkers } from './orrery-colonization-markers';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { OrreryMoonTransitLabels } from './orrery-moon-transit-labels';
import type { EuropaImpactMissionState } from '@app/core/models';
import { buildOrreryInfrastructure } from './orrery-infrastructure-builder';
import { OrreryInfrastructureController } from './orrery-infrastructure-controller';
@Component({
  selector: 'app-orrery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ColonizationMarkerLayerComponent],
  providers: [
    OrreryShipmentService,
    { provide: ORRERY_SHIPMENT_ORBITS, useValue: ORRERY_SHIPMENT_ORBIT_DEFINITIONS },
  ],
  templateUrl: './orrery.component.html',
  styleUrl: './orrery.component.scss',
})
export class OrreryComponent implements AfterViewInit, OnDestroy {
  readonly selectedPlanetId = input<string | null>(null);
  readonly sunFocused = input(false);
  readonly overviewZoom = input<OrreryOverviewZoom>('inner');
  readonly isActive = input(true);
  readonly focusChanged = output<string | null>();
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly debug = inject(DebugService);
  private readonly eventBus = inject(EventBusService);
  private readonly shipments = inject(OrreryShipmentService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly ngZone = inject(NgZone);
  private readonly rotationClock = inject(PlanetRotationClockService);
  private readonly colonizationUi = inject(ColonizationUiStateService);
  @ViewChild('orreryCanvas')
  private readonly canvasRef!: ElementRef<HTMLCanvasElement>;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.OrthographicCamera | THREE.PerspectiveCamera;
  private postProcessing: OrreryPostProcessing = {
    composer: null,
    pixelatePass: null,
    outputPass: null,
  };
  private visualEffectsConfig: OrreryVisualEffectsConfig = DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG;
  private readonly planetCollections = createOrreryPlanetCollections();
  private readonly planetOrbitEntries = Object.entries(PLANET_ORBITS).filter(([planetId]) =>
    isVisibleOrreryPlanetId(planetId)
  );
  private readonly renderVectors = createOrreryRenderVectors();
  private readonly shipmentRenderState = createOrreryShipmentState();
  private readonly infrastructureRenderState = buildOrreryInfrastructure(
    this.data.getOrreryInfrastructure()
  );
  private readonly infrastructureController = new OrreryInfrastructureController(
    this.infrastructureRenderState,
    this.data.getOrreryInfrastructure(),
    (presetId) => this.debug.isOrreryInfrastructureForcedVisible(presetId)
  );
  private readonly moonTransitLabels = new OrreryMoonTransitLabels(
    this.data.getAllMoons(),
    this.planetCollections,
    () => this.camera,
    () => this.canvasRef.nativeElement.getBoundingClientRect()
  );
  private readonly colonizationMarkers = new OrreryColonizationMarkers(
    this.data,
    this.gameState,
    this.colonizationUi,
    this.planetCollections,
    () => this.camera,
    () => this.selectedPlanetId()
  );
  readonly colonizationMarkerViews = this.colonizationMarkers.markerViews;
  readonly moonTransitTooltipViews = this.moonTransitLabels.views;
  private orbitBaseColor = '';
  private orbitHoverColor = '';
  private dysonSwarm!: OrreryDysonSwarm;
  private sunObjects: OrrerySunObjects | null = null;
  private sunGlow: OrrerySunGlowObjects | null = null;
  private sunShine: OrrerySunShineObjects | null = null;
  private asteroidBelt!: OrreryAsteroidBelt;
  private shipmentVisualConfig: OrreryShipmentVisualConfig = DEFAULT_ORRERY_SHIPMENT_VISUAL_CONFIG;
  private intersectionObserver: IntersectionObserver | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private safeFrame: OrrerySafeFrame = FULL_ORRERY_SAFE_FRAME;
  private readonly interaction = new OrrerySuggestionInteractionController(
    () => this.canvasRef.nativeElement,
    () => this.camera,
    this.planetCollections,
    this.eventBus,
    () => this.selectedPlanetId(),
    () => this.sunFocused() || !this.isActive(),
    () => this.colonizationUi.activePlanetId(),
    (task) => this.ngZone.run(task),
    (planetId) => this.colonizationMarkers.getRegionMask(planetId),
    (planetId, regionId) => this.colonizationUi.selectGlobeRegion(planetId, regionId),
    (planetId, regionId) => this.colonizationUi.hoverRegion(planetId, regionId),
  );
  private readonly canvasHandlers = createOrreryCanvasHandlers(this.interaction);
  private readonly renderAdapter = new OrreryRenderAdapter(
    this.gameState,
    this.shipments,
    {
      camera: () => this.camera,
      scene: () => this.scene,
      renderer: () => this.renderer,
      postProcessing: () => this.postProcessing,
      visualEffectsConfig: () => this.visualEffectsConfig,
      orbitBaseColor: () => this.orbitBaseColor,
      orbitHoverColor: () => this.orbitHoverColor,
      dysonSwarm: () => this.dysonSwarm,
      sunGlow: () => this.sunGlow,
      sunShine: () => this.sunShine,
      asteroidBelt: () => this.asteroidBelt,
      shipmentRenderState: () => this.shipmentRenderState,
      shipmentVisualConfig: () => this.shipmentVisualConfig,
      fullDysonSwarm: () => this.debug.fullDysonSwarm(),
      selectedPlanetId: () => this.selectedPlanetId(),
      sunFocused: () => this.sunFocused(),
      colonizationPlanetId: () => this.colonizationUi.activePlanetId(),
      overviewZoom: () => this.overviewZoom(),
      focusChanged: (planetId) => this.focusChanged.emit(planetId),
      safeFrame: () => this.safeFrame,
      updateMoonTransitLabels: (missions, timestampMs) =>
        this.updateMoonTransitLabels(missions, timestampMs),
      beforeRender: () => this.colonizationMarkers.update(),
      infrastructureController: () => this.infrastructureController,
      oceanGeography: () => ({
        mars: this.data.getColonizationPocGeography('mars'),
        venus: this.data.getColonizationPocGeography('venus'),
      }),
    },
    this.interaction,
    this.planetOrbitEntries,
    this.planetCollections,
    this.renderVectors,
    this.rotationClock
  );
  private readonly animation = new OrreryAnimationController(
    () => this.visualEffectsConfig.fps,
    (frameMultiplier) => {
      if (!this.isActive()) return;
      this.renderAdapter.renderFrame(frameMultiplier);
    }
  );
  ngAfterViewInit(): void {
    const canvas = this.canvasRef.nativeElement;
    const aspect = canvas.clientWidth / (canvas.clientHeight || 1);
    this.renderer = createRenderer(canvas);
    this.scene = new THREE.Scene();
    this.camera = createCamera(aspect);
    const styles = getComputedStyle(document.documentElement);
    const backdropPalette = readOrreryBackdropPalette(styles);
    this.colonizationMarkers.configureSurfacePalette(
      readColonizationSurfacePalette(styles, this.renderer.getPixelRatio()));
    this.orbitBaseColor = backdropPalette.orbit;
    this.orbitHoverColor = backdropPalette.orbitHover;
    this.visualEffectsConfig = readOrreryVisualEffectsConfig(styles);
    this.shipmentVisualConfig = readOrreryShipmentVisualConfig(styles);
    createLights(this.scene);
    this.sunObjects = buildSun(this.scene);
    this.dysonSwarm = this.sunObjects.swarm;
    this.planetCollections.raycastTargets.push(this.sunObjects.hitArea);
    this.sunShine = buildSunShine(this.scene, this.visualEffectsConfig.sunShine);
    this.sunGlow = buildSunGlow(this.scene, this.visualEffectsConfig.sunGlow);
    this.asteroidBelt = buildAsteroidBelt(this.scene);
    this.scene.add(this.shipmentRenderState.group);
    this.scene.add(this.infrastructureRenderState.group);
    this.buildPlanets(backdropPalette);
    buildOrreryMoons(
      this.scene,
      this.data.getAllMoons(),
      this.planetCollections,
      backdropPalette.orbit
    );
    this.setupPostProcessing(canvas);
    this.ngZone.runOutsideAngular(() => addOrreryCanvasListeners(canvas, this.canvasHandlers));
    const observers = createOrreryObservers(
      canvas,
      (isVisible) => (isVisible ? this.animation.start() : this.animation.stop()),
      (rect) => this.onResize(rect)
    );
    this.intersectionObserver = observers.intersectionObserver;
    this.resizeObserver = observers.resizeObserver;
    this.setupBusSubscriptions();
    this.animation.start();
  }
  ngOnDestroy(): void {
    this.animation.stop();
    this.intersectionObserver?.disconnect();
    this.resizeObserver?.disconnect();
    const canvas = this.canvasRef?.nativeElement;
    if (canvas) removeOrreryCanvasListeners(canvas, this.canvasHandlers);
    disposeOrreryPostProcessing(this.postProcessing);
    this.postProcessing = { composer: null, pixelatePass: null, outputPass: null };
    this.colonizationMarkers.clear();
    this.moonTransitLabels.clear();
    if (this.scene && this.renderer) disposeScene(this.scene, this.renderer);
    clearOrreryPlanetCollections(this.planetCollections);
    this.sunGlow = null;
    this.sunShine = null;
    this.sunObjects = null;
  }
  private buildPlanets(backdropPalette: OrreryBackdropPalette): void {
    buildOrreryPlanets(
      this.scene,
      this.data.getAllPlanets(),
      backdropPalette,
      this.visualEffectsConfig,
      this.planetCollections
    );
  }
  private setupBusSubscriptions(): void {
    subscribeToOrreryHoverSync(this.eventBus, this.destroyRef, this.interaction);
  }
  private setupPostProcessing(canvas: HTMLCanvasElement): void {
    this.postProcessing = createOrreryPostProcessing(
      this.renderer,
      this.scene,
      this.camera,
      canvas,
      this.visualEffectsConfig
    );
  }
  private updateMoonTransitLabels(
    missions: Readonly<Record<string, EuropaImpactMissionState>>,
    timestampMs: number
  ): void {
    this.moonTransitLabels.update({ missions, timestampMs });
  }
  private onResize({ width, height }: DOMRectReadOnly): void {
    if (width === 0 || height === 0) return;
    this.safeFrame = resolveOrrerySafeFrame(
      { width, height },
      readOrreryViewportInsets(getComputedStyle(document.documentElement))
    );
    this.renderer.setSize(width, height, false);
    updateCameraAspect(this.camera, width / height, this.safeFrame);
    this.postProcessing.composer?.setSize(width, height);
    this.postProcessing.pixelatePass?.setSize(width, height);
  }
}
