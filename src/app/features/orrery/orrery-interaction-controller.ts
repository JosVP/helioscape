import * as THREE from 'three';
import type { ColonizationPlanetId } from '@app/core/models';
import { EventBusService } from '@app/core/services/event-bus.service';
import type { OrreryPlanetCollections } from './orrery-planets';
import { getRegionPointerTargets, resolveOrreryPlanetFromPointer,
  resolveOrreryRegionFromPointer } from './orrery-pointer';
import { OrreryPlanetRotationController } from './orrery-planet-rotation-controller';
import type { OrreryRegionMask } from './orrery-region-mask.model';

type AngularRunner = (task: () => void) => void;

export class OrreryInteractionController {
  private hoveredPlanetIdValue: string | null = null;
  private externalHoveredPlanetIdValue: string | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private suppressClickAfterDrag = false;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  readonly planetRotation = new OrreryPlanetRotationController();

  constructor(
    private readonly getCanvas: () => HTMLCanvasElement,
    private readonly getCamera: () => THREE.OrthographicCamera | THREE.PerspectiveCamera,
    private readonly planetCollections: OrreryPlanetCollections,
    private readonly eventBus: EventBusService,
    private readonly getSelectedPlanetId: () => string | null = () => null,
    private readonly isSunFocused: () => boolean = () => false,
    private readonly getColonizationPlanetId: () => ColonizationPlanetId | null = () => null,
    private readonly runInAngular: AngularRunner = (task) => task(),
    private readonly getRegionMask: (planetId: ColonizationPlanetId) => OrreryRegionMask | null = () => null,
    private readonly onRegionSelected: (planetId: ColonizationPlanetId, regionId: string) => void = () => {},
    private readonly onRegionHovered: (planetId: ColonizationPlanetId, regionId: string | null) => void = () => {},
  ) {}

  get hoveredPlanetId(): string | null {
    return this.hoveredPlanetIdValue;
  }

  get externalHoveredPlanetId(): string | null {
    return this.externalHoveredPlanetIdValue;
  }

  setExternalHoveredPlanetId(planetId: string | null): void {
    this.externalHoveredPlanetIdValue = planetId;
  }

  handleClick(event: MouseEvent): void {
    if (this.suppressClickAfterDrag) {
      this.suppressClickAfterDrag = false;
      return;
    }
    const activePlanetId = this.getColonizationPlanetId();
    if (activePlanetId && this.getSelectedPlanetId() === activePlanetId &&
        !this.isSunFocused()) {
      const regionId = this.resolveRegionIdFromPointerEvent(event, activePlanetId);
      if (regionId) {
        this.runInAngular(() => this.onRegionSelected(activePlanetId, regionId));
      }
      return;
    }
    if (this.getSelectedPlanetId() !== null || this.isSunFocused()) return;
    const planetId = this.resolvePlanetIdFromPointerEvent(event);
    if (planetId) {
      this.runInAngular(() => this.eventBus.planetSelected$.next(planetId));
      this.getCanvas().style.removeProperty('cursor');
    }
  }

  handlePointerDown(event: PointerEvent): void {
    const colonizationPlanetId = this.getColonizationPlanetId();
    this.planetRotation.syncMode(colonizationPlanetId, performance.now());
    if (!colonizationPlanetId || this.getSelectedPlanetId() !== colonizationPlanetId) return;
    if (this.resolvePlanetIdFromPointerEvent(event) !== colonizationPlanetId) return;
    event.preventDefault();
    this.suppressClickAfterDrag = false;
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;
    this.planetRotation.beginDrag(event.pointerId, event.clientX, event.clientY);
    this.getCanvas().setPointerCapture(event.pointerId);
    this.getCanvas().style.cursor = 'grabbing';
  }

  handlePointerMove(event: PointerEvent): void {
    const canvas = this.getCanvas();
    if (this.planetRotation.drag(event.pointerId, event.clientX, event.clientY)) {
      if (Math.hypot(event.clientX - this.dragStartX, event.clientY - this.dragStartY) >= 4) {
        this.suppressClickAfterDrag = true;
      }
      event.preventDefault();
      canvas.style.cursor = 'grabbing';
      return;
    }
    if (this.getSelectedPlanetId() !== null || this.isSunFocused()) {
      const activePlanetId = this.getColonizationPlanetId();
      this.planetRotation.syncMode(activePlanetId, performance.now());
      const overActivePlanet = !this.isSunFocused() && activePlanetId !== null &&
        this.resolvePlanetIdFromPointerEvent(event) === activePlanetId;
      if (activePlanetId && this.getSelectedPlanetId() === activePlanetId) {
        const regionId = overActivePlanet
          ? this.resolveRegionIdFromPointerEvent(event, activePlanetId) : null;
        this.runInAngular(() => this.onRegionHovered(activePlanetId, regionId));
      }
      canvas.style.cursor = overActivePlanet ? 'grab' : 'default';
      return;
    }
    const nextPlanetId = this.resolvePlanetIdFromPointerEvent(event);
    if (nextPlanetId === this.hoveredPlanetIdValue) return;
    this.hoveredPlanetIdValue = nextPlanetId;
    this.runInAngular(() => this.eventBus.planetHovered$.next(nextPlanetId));
    canvas.style.cursor = nextPlanetId === null ? 'default' : 'pointer';
  }

  handlePointerUp(event: PointerEvent): void {
    if (!this.planetRotation.endDrag(event.pointerId)) return;
    const canvas = this.getCanvas();
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    canvas.style.cursor = 'grab';
  }

  handlePointerCancel(event: PointerEvent): void {
    if (!this.planetRotation.endDrag(event.pointerId)) return;
    this.suppressClickAfterDrag = false;
    this.getCanvas().style.removeProperty('cursor');
  }

  handlePointerLeave(): void {
    if (this.planetRotation.isDragging) return;
    this.hoveredPlanetIdValue = null;
    this.runInAngular(() => this.eventBus.planetHovered$.next(null));
    const activePlanetId = this.getColonizationPlanetId();
    if (activePlanetId && this.getSelectedPlanetId() === activePlanetId) {
      this.runInAngular(() => this.onRegionHovered(activePlanetId, null));
    }
    const canvas = this.getCanvas();
    if (this.getSelectedPlanetId() !== null) {
      canvas.style.removeProperty('cursor');
    } else {
      canvas.style.cursor = 'default';
    }
  }

  private resolvePlanetIdFromPointerEvent(event: MouseEvent): string | null {
    return resolveOrreryPlanetFromPointer(event, {
      canvas: this.getCanvas(),
      camera: this.getCamera(),
      raycaster: this.raycaster,
      pointer: this.pointer,
      targets: this.planetCollections.raycastTargets,
    });
  }

  private resolveRegionIdFromPointerEvent(event: MouseEvent,
    planetId: ColonizationPlanetId): string | null {
    const planetMesh = this.planetCollections.planetMeshes.get(planetId);
    const regionMask = this.getRegionMask(planetId);
    if (!planetMesh || !regionMask) return null;
    return resolveOrreryRegionFromPointer(event, {
      canvas: this.getCanvas(),
      camera: this.getCamera(),
      raycaster: this.raycaster,
      pointer: this.pointer,
      planetMesh,
      regionMask,
      targets: getRegionPointerTargets(planetMesh),
    });
  }
}
