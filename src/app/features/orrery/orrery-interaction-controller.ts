import * as THREE from 'three';
import { EventBusService } from '@app/core/services/event-bus.service';
import type { OrreryPlanetCollections } from './orrery-planets';
import { resolveOrreryPlanetFromPointer } from './orrery-pointer';

export class OrreryInteractionController {
  private hoveredPlanetIdValue: string | null = null;
  private externalHoveredPlanetIdValue: string | null = null;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();

  constructor(
    private readonly getCanvas: () => HTMLCanvasElement,
    private readonly getCamera: () => THREE.OrthographicCamera | THREE.PerspectiveCamera,
    private readonly planetCollections: OrreryPlanetCollections,
    private readonly eventBus: EventBusService,
    private readonly getSelectedPlanetId: () => string | null = () => null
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
    if (this.getSelectedPlanetId() !== null) return;
    const planetId = this.resolvePlanetIdFromPointerEvent(event);
    if (planetId) {
      this.eventBus.planetSelected$.next(planetId);
      this.getCanvas().style.removeProperty('cursor');
    }
  }

  handleMouseMove(event: MouseEvent): void {
    const canvas = this.getCanvas();
    if (this.getSelectedPlanetId() !== null) {
      canvas.style.removeProperty('cursor');
      return;
    }
    const nextPlanetId = this.resolvePlanetIdFromPointerEvent(event);
    if (nextPlanetId === this.hoveredPlanetIdValue) return;
    this.hoveredPlanetIdValue = nextPlanetId;
    this.eventBus.planetHovered$.next(nextPlanetId);
    canvas.style.cursor = nextPlanetId === null ? 'default' : 'pointer';
  }

  handleMouseLeave(): void {
    this.hoveredPlanetIdValue = null;
    this.eventBus.planetHovered$.next(null);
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
