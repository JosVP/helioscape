import * as THREE from 'three';
import { EventBusService } from '@app/core/services/event-bus.service';
import type { OrreryPlanetCollections } from './orrery-planets';
import { resolveOrreryPlanetFromPointer } from './orrery-pointer';
import { OrreryPlanetRotationController } from './orrery-planet-rotation-controller';

type AngularRunner = (task: () => void) => void;

export class OrreryInteractionController {
  private hoveredPlanetIdValue: string | null = null;
  private externalHoveredPlanetIdValue: string | null = null;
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
    private readonly getColonizationPlanetId: () => string | null = () => null,
    private readonly runInAngular: AngularRunner = (task) => task(),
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
    this.planetRotation.beginDrag(event.pointerId, event.clientX, event.clientY);
    this.getCanvas().setPointerCapture(event.pointerId);
    this.getCanvas().style.cursor = 'grabbing';
  }

  handlePointerMove(event: PointerEvent): void {
    const canvas = this.getCanvas();
    if (this.planetRotation.drag(event.pointerId, event.clientX, event.clientY)) {
      event.preventDefault();
      canvas.style.cursor = 'grabbing';
      return;
    }
    if (this.getSelectedPlanetId() !== null || this.isSunFocused()) {
      const activePlanetId = this.getColonizationPlanetId();
      this.planetRotation.syncMode(activePlanetId, performance.now());
      const overActivePlanet = !this.isSunFocused() && activePlanetId !== null &&
        this.resolvePlanetIdFromPointerEvent(event) === activePlanetId;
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
    this.getCanvas().style.removeProperty('cursor');
  }

  handlePointerLeave(): void {
    if (this.planetRotation.isDragging) return;
    this.hoveredPlanetIdValue = null;
    this.runInAngular(() => this.eventBus.planetHovered$.next(null));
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
}
