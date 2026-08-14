import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone,
  OnDestroy, ViewChild, inject, input, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import * as THREE from 'three';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { OrreryAnimationController } from './orrery-animation-controller';
import { addOrreryCanvasListeners, createOrreryObservers, removeOrreryCanvasListeners,
  type OrreryCanvasHandlers } from './orrery-dom';
import { buildOrreryPlanets, clearOrreryPlanetCollections } from './orrery-planets';
import { OrreryInteractionController } from './orrery-interaction-controller';
import { buildOrreryMoons } from './orrery-moons';
import type { OrreryAsteroidBelt } from './orrery-asteroid-belt';
import { createOrreryPostProcessing, disposeOrreryPostProcessing,
  type OrreryPostProcessing } from './orrery-post-processing';
import { OrreryRenderAdapter } from './orrery-render-adapter';
import { createOrreryPlanetCollections, createOrreryRenderVectors } from './orrery-runtime-state';
import { DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG, PLANET_ORBITS,
  isVisibleOrreryPlanetId } from './orrery-scene.config';
import { buildAsteroidBelt, buildSun, buildSunGlow, buildSunShine, createCamera, createLights,
  createRenderer, disposeScene, updateCameraAspect } from './orrery-scene.builder';
import type { OrreryBackdropPalette, OrrerySunGlowObjects, OrrerySunShineObjects,
  OrreryVisualEffectsConfig } from './orrery-scene.types';
import { readColonizationSurfacePalette, readOrreryBackdropPalette, readOrreryViewportInsets, readOrreryVisualEffectsConfig } from './orrery-style-config';
import { PlanetRotationClockService } from '@app/shared/rendering/planet-rotation-clock.service';
import { FULL_ORRERY_SAFE_FRAME, resolveOrrerySafeFrame,
  type OrrerySafeFrame } from './orrery-camera-math';
import type { OrreryOverviewZoom } from './orrery-overview-camera';
import { ColonizationMarkerLayerComponent } from './colonization-marker-layer.component';
import { OrreryColonizationMarkers } from './orrery-colonization-markers';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
@Component({
  selector: 'app-orrery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ColonizationMarkerLayerComponent],
  templateUrl: './orrery.component.html',
  styleUrl: './orrery.component.scss',
})
export class OrreryComponent implements AfterViewInit, OnDestroy {
  readonly selectedPlanetId = input<string | null>(null);
  readonly overviewZoom = input<OrreryOverviewZoom>('inner');
  readonly focusChanged = output<string | null>();
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly ngZone = inject(NgZone);
  private readonly rotationClock = inject(PlanetRotationClockService);
  private readonly colonizationUi = inject(ColonizationUiStateService);
  @ViewChild('orreryCanvas')
  private readonly canvasRef!: ElementRef<HTMLCanvasElement>;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.OrthographicCamera | THREE.PerspectiveCamera;
  private postProcessing: OrreryPostProcessing = { composer: null, pixelatePass: null, outputPass: null };
  private visualEffectsConfig: OrreryVisualEffectsConfig = DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG;
  private readonly planetCollections = createOrreryPlanetCollections();
  private readonly planetOrbitEntries = Object.entries(PLANET_ORBITS)
    .filter(([planetId]) => isVisibleOrreryPlanetId(planetId));
  private readonly renderVectors = createOrreryRenderVectors();
  private readonly colonizationMarkers = new OrreryColonizationMarkers(
    this.data, this.gameState, this.colonizationUi, this.planetCollections,
    () => this.camera, () => this.selectedPlanetId(),
  );
  readonly colonizationMarkerViews = this.colonizationMarkers.markerViews;
  private orbitBaseColor = '';
  private orbitHoverColor = '';
  private dysonMaterial!: THREE.MeshStandardMaterial;
  private sunGlow: OrrerySunGlowObjects | null = null;
  private sunShine: OrrerySunShineObjects | null = null;
  private asteroidBelt!: OrreryAsteroidBelt;
  private intersectionObserver: IntersectionObserver | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private safeFrame: OrrerySafeFrame = FULL_ORRERY_SAFE_FRAME;
  private readonly interaction = new OrreryInteractionController(
    () => this.canvasRef.nativeElement,
    () => this.camera,
    this.planetCollections,
    this.eventBus,
    () => this.selectedPlanetId(),
    () => this.colonizationUi.activePlanetId(),
    (task) => this.ngZone.run(task),
  );
  private readonly canvasHandlers: OrreryCanvasHandlers = {
    click: (event: MouseEvent): void => this.interaction.handleClick(event),
    pointerDown: (event): void => this.interaction.handlePointerDown(event),
    pointerMove: (event): void => this.interaction.handlePointerMove(event),
    pointerUp: (event): void => this.interaction.handlePointerUp(event),
    pointerCancel: (event): void => this.interaction.handlePointerCancel(event),
    pointerLeave: (): void => this.interaction.handlePointerLeave(),
  };
  private readonly renderAdapter = new OrreryRenderAdapter(
    this.gameState,
    {
      camera: () => this.camera,
      scene: () => this.scene,
      renderer: () => this.renderer,
      postProcessing: () => this.postProcessing,
      visualEffectsConfig: () => this.visualEffectsConfig,
      orbitBaseColor: () => this.orbitBaseColor,
      orbitHoverColor: () => this.orbitHoverColor,
      dysonMaterial: () => this.dysonMaterial,
      sunGlow: () => this.sunGlow,
      sunShine: () => this.sunShine,
      asteroidBelt: () => this.asteroidBelt,
      selectedPlanetId: () => this.selectedPlanetId(),
      colonizationPlanetId: () => this.colonizationUi.activePlanetId(),
      overviewZoom: () => this.overviewZoom(),
      focusChanged: (planetId) => this.focusChanged.emit(planetId),
      safeFrame: () => this.safeFrame,
    },
    this.interaction,
    this.planetOrbitEntries,
    this.planetCollections,
    this.renderVectors,
    this.rotationClock,
  );
  private readonly animation = new OrreryAnimationController(
    () => this.visualEffectsConfig.fps,
    (frameMultiplier) => {
      this.renderAdapter.renderFrame(frameMultiplier);
      this.colonizationMarkers.update();
    },
  );
  ngAfterViewInit(): void {
    const canvas = this.canvasRef.nativeElement;
    const aspect = canvas.clientWidth / (canvas.clientHeight || 1);
    this.renderer = createRenderer(canvas);
    this.scene = new THREE.Scene();
    this.camera = createCamera(aspect);
    const styles = getComputedStyle(document.documentElement);
    const backdropPalette = readOrreryBackdropPalette(styles);
    this.colonizationMarkers.configureSurfacePalette(readColonizationSurfacePalette(styles));
    this.orbitBaseColor = backdropPalette.orbit;
    this.orbitHoverColor = backdropPalette.orbitHover;
    this.visualEffectsConfig = readOrreryVisualEffectsConfig(styles);
    createLights(this.scene);
    this.dysonMaterial = buildSun(this.scene).dysonMaterial;
    this.sunShine = buildSunShine(this.scene, this.visualEffectsConfig.sunShine);
    this.sunGlow = buildSunGlow(this.scene, this.visualEffectsConfig.sunGlow);
    this.asteroidBelt = buildAsteroidBelt(this.scene);
    this.buildPlanets(backdropPalette);
    buildOrreryMoons(this.scene, this.data.getAllMoons(), this.planetCollections,
      backdropPalette.orbit);
    this.setupPostProcessing(canvas);
    this.ngZone.runOutsideAngular(() => addOrreryCanvasListeners(canvas, this.canvasHandlers));
    const observers = createOrreryObservers(
      canvas,
      (isVisible) => isVisible ? this.animation.start() : this.animation.stop(),
      (rect) => this.onResize(rect),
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
    if (this.scene && this.renderer) disposeScene(this.scene, this.renderer);
    clearOrreryPlanetCollections(this.planetCollections);
    this.sunGlow = null;
    this.sunShine = null;
  }
  private buildPlanets(backdropPalette: OrreryBackdropPalette): void {
    buildOrreryPlanets(
      this.scene,
      this.data.getAllPlanets(),
      backdropPalette,
      this.visualEffectsConfig,
      this.planetCollections,
    );
  }
  private setupBusSubscriptions(): void {
    this.eventBus.planetHovered$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((planetId) => this.interaction.setExternalHoveredPlanetId(planetId));
  }
  private setupPostProcessing(canvas: HTMLCanvasElement): void {
    this.postProcessing = createOrreryPostProcessing(this.renderer, this.scene, this.camera,
      canvas, this.visualEffectsConfig);
  }
  private onResize({ width, height }: DOMRectReadOnly): void {
    if (width === 0 || height === 0) return;
    this.safeFrame = resolveOrrerySafeFrame({ width, height },
      readOrreryViewportInsets(getComputedStyle(document.documentElement)));
    this.renderer.setSize(width, height, false);
    updateCameraAspect(this.camera, width / height, this.safeFrame);
    this.postProcessing.composer?.setSize(width, height);
    this.postProcessing.pixelatePass?.setSize(width, height);
  }
}
