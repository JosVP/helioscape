import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  inject,
  input,
} from '@angular/core';
import * as THREE from 'three';
import type { PlanetData, PlanetState } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { disposeScene } from '@app/features/orrery/orrery-disposal';
import { loadOrrerySvgTexture } from '@app/features/orrery/orrery-textures';
import {
  createPlanetSurfaceMaterial,
  getPlanetRotationRadians,
  updatePlanetSurfaceMaterial,
} from '@app/shared/rendering/planet-surface-material';
import { PlanetRotationClockService } from '@app/shared/rendering/planet-rotation-clock.service';
import { createMoonGeometry } from '@app/shared/rendering/moon-geometry';
import type { PlanetSurfaceMaterial } from '@app/shared/rendering/planet-surface.types';
import { updatePlanetOcean } from '@app/shared/rendering/planet-ocean-rendering';

const PREVIEW_SPHERE_RADIUS = 0.82;
const PREVIEW_CAMERA_DISTANCE = 3;
const PREVIEW_MAX_PIXEL_RATIO = 2;
const MOON_TEXTURE_PATH = '/assets/ai/svg/planets/textures/moon-surface-placeholder.svg';

export function getMenuPlanetRotationRadians(
  elapsedMs: number,
  planet: PlanetData,
  planetState: PlanetState | undefined,
): number {
  return getPlanetRotationRadians(elapsedMs, planet, planetState);
}

@Component({
  selector: 'app-planet-preview',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './planet-preview.component.html',
  styleUrl: './planet-preview.component.scss',
})
export class PlanetPreviewComponent implements AfterViewInit, OnDestroy {
  readonly planetId = input.required<string>();
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);
  private readonly rotationClock = inject(PlanetRotationClockService);

  // Angular assigns this query before ngAfterViewInit.
  @ViewChild('previewCanvas') private readonly canvasRef!: ElementRef<HTMLCanvasElement>;

  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.OrthographicCamera | null = null;
  private mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material> | null = null;
  private planetMaterial: PlanetSurfaceMaterial | null = null;
  private rafId: number | null = null;
  private canvasWidth = 0;
  private canvasHeight = 0;
  private intersectionObserver: IntersectionObserver | null = null;
  private resizeObserver: ResizeObserver | null = null;

  ngAfterViewInit(): void {
    const canvas = this.canvasRef.nativeElement;
    const planetId = this.planetId();
    const moon = this.data.getMoonData(planetId);
    const planet = moon ? null : this.data.getPlanet(planetId);
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, PREVIEW_MAX_PIXEL_RATIO));
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    this.camera.position.z = PREVIEW_CAMERA_DISTANCE;
    const material = planet
      ? createPlanetSurfaceMaterial(planet, { lightingEnabled: false })
      : new THREE.MeshBasicMaterial({
        color: moon?.visual.color ?? '#ffffff',
        map: loadOrrerySvgTexture(MOON_TEXTURE_PATH, 'moon-preview'),
      });
    this.planetMaterial = planet ? material as PlanetSurfaceMaterial : null;
    const geometry = moon
      ? createMoonGeometry(moon.id, { ...moon.visual, visualRadius: PREVIEW_SPHERE_RADIUS })
      : new THREE.SphereGeometry(PREVIEW_SPHERE_RADIUS, 48, 48);
    this.mesh = new THREE.Mesh(geometry, material);
    this.scene.add(this.mesh);
    this.resize(canvas.getBoundingClientRect());

    this.intersectionObserver = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) this.start();
      else this.stop();
    });
    this.intersectionObserver.observe(canvas);
    this.resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) this.resize(entry.contentRect);
    });
    this.resizeObserver.observe(canvas);
    this.start();
  }

  ngOnDestroy(): void {
    this.stop();
    this.intersectionObserver?.disconnect();
    this.resizeObserver?.disconnect();
    if (this.scene && this.renderer) disposeScene(this.scene, this.renderer);
    this.mesh = null;
    this.planetMaterial = null;
    this.camera = null;
    this.scene = null;
    this.renderer = null;
  }

  private start(): void {
    if (this.rafId !== null) return;
    this.animate(performance.now());
  }

  private stop(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }

  private animate(timestampMs: number): void {
    this.rafId = requestAnimationFrame((nextTimestampMs) => this.animate(nextTimestampMs));
    const renderer = this.renderer;
    const scene = this.scene;
    const camera = this.camera;
    const mesh = this.mesh;
    if (!renderer || !scene || !camera || !mesh) return;

    const planets = this.gameState.planets();
    const terraforming = this.gameState.terraforming();
    const isPaused = this.gameState.isPaused();
    const gameSpeed = this.gameState.gameSpeed();
    const impacted = this.gameState.europaState().impacted;
    const planetId = this.planetId();
    const moon = this.data.getMoonData(planetId);
    const planet = moon ? null : this.data.getPlanet(planetId);
    const elapsedMs = this.rotationClock.sample(timestampMs, isPaused, gameSpeed);
    if (planet && this.planetMaterial) {
      const state = planets[planet.id];
      const cloudSpeed = state?.visualParams.cloudRotationSpeed ??
        planet.initialState.cloudRotationSpeed;
      updatePlanetSurfaceMaterial(
        this.planetMaterial,
        planet,
        state,
        terraforming[planet.id] !== undefined,
        this.rotationClock.sampleCloudTextureOffset(planet.id, elapsedMs, cloudSpeed),
      );
      if (planet.id === 'mars' || planet.id === 'venus') {
        updatePlanetOcean(this.planetMaterial, { planet, state,
          terraforming: terraforming[planet.id], impacted,
          geography: this.data.getColonizationPocGeography(planet.id) });
      }
    }
    const rotationPlanet = planet ?? this.data.getPlanet('earth');
    const rotationState = planets[rotationPlanet.id];
    const spinSpeed = rotationState?.visualParams.axisSpinSpeed ??
      rotationPlanet.initialState.axisSpinSpeed;
    mesh.rotation.y = this.rotationClock.samplePlanetRotationRadians(
      rotationPlanet.id,
      elapsedMs,
      spinSpeed,
    );
    renderer.render(scene, camera);
  }

  private resize(rect: DOMRectReadOnly | DOMRect): void {
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    if (!this.renderer || width <= 0 || height <= 0 ||
        (width === this.canvasWidth && height === this.canvasHeight)) return;
    this.canvasWidth = width;
    this.canvasHeight = height;
    this.renderer.setSize(width, height, false);
  }
}
