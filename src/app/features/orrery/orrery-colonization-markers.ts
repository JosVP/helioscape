import { signal } from '@angular/core';
import * as THREE from 'three';
import type { ColonizationPlanetId, RegionCoordinates } from '@app/core/models';
import type { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import type { DataService } from '@app/core/services/data.service';
import type { GameStateService } from '@app/core/services/game-state.service';
import type { ColonizationProjectionService } from '@app/core/systems/colonization-projection.service';
import type { ColonizationMarkerKind, ColonizationMarkerView } from './orrery-colonization-marker.model';
import type { OrreryPlanetCollections } from './orrery-planets';
import { PLANET_ORBITS } from './orrery-scene.config';

const MARKER_RADIUS_MULTIPLIER = 1.18;

interface MarkerProjection {
  readonly xPercent: number;
  readonly yPercent: number;
  readonly visible: boolean;
}

export class OrreryColonizationMarkers {
  readonly markerViews = signal<readonly ColonizationMarkerView[]>([]);

  constructor(
    private readonly data: DataService,
    private readonly gameState: GameStateService,
    private readonly uiState: ColonizationUiStateService,
    private readonly projections: ColonizationProjectionService,
    private readonly collections: OrreryPlanetCollections,
    private readonly getCamera: () => THREE.Camera,
    private readonly getSelectedPlanetId: () => string | null,
  ) {}

  update(): void {
    const planetId = this.uiState.activePlanetId();
    if (!planetId || this.getSelectedPlanetId() !== planetId) {
      if (this.markerViews().length > 0) this.markerViews.set([]);
      return;
    }
    const mesh = this.collections.planetMeshes.get(planetId);
    const config = PLANET_ORBITS[planetId];
    if (!mesh || !config) return;
    mesh.updateWorldMatrix(true, false);
    const state = this.gameState.colonization()[planetId];
    const selectedRegionId = this.uiState.selectedRegionId();
    const selectedPhaseId = this.uiState.selectedProjectionPhaseId();
    const views = this.data.getColonizationPlanet(planetId).regions.flatMap((region) => {
      const projection = projectColonizationMarker(region.center, config.visualRadius,
        mesh, this.getCamera());
      if (!projection.visible) return [];
      const settlement = Object.values(state.settlements).find((item) => item.regionId === region.id);
      const commitment = state.commitments.find((item) =>
        item.kind === 'founding' && item.regionId === region.id);
      const kind: ColonizationMarkerKind = settlement
        ? 'settlement' : commitment ? 'commitment' : 'candidate';
      const status = kind === 'settlement' ? 'settlement' : kind === 'commitment'
        ? 'colony commitment' : 'candidate region';
      const projected = selectedPhaseId
        ? this.projections.lookup(planetId, region.id, selectedPhaseId) : null;
      const projectionOverlay = projected?.status === 'available'
        ? projected.projection.surfaceState : projected ? 'unavailable' : null;
      return [{ regionId: region.id, label: region.displayName,
        ariaLabel: `${region.displayName}, ${status}${projectionOverlay
          ? `, projected surface ${projectionOverlay.replace('_', ' ')}` : ''}. Select region.`, kind,
        xPercent: projection.xPercent, yPercent: projection.yPercent,
        selected: selectedRegionId === region.id, projectionOverlay } satisfies ColonizationMarkerView];
    });
    this.markerViews.set(views);
  }

  clear(): void { this.markerViews.set([]); }
}

export function projectColonizationMarker(coordinates: RegionCoordinates, radius: number,
  planetMesh: THREE.Object3D, camera: THREE.Camera): MarkerProjection {
  const latitude = THREE.MathUtils.degToRad(coordinates.latitude);
  const longitude = THREE.MathUtils.degToRad(coordinates.longitude);
  const surface = new THREE.Vector3(
    Math.cos(latitude) * Math.sin(longitude),
    Math.sin(latitude),
    Math.cos(latitude) * Math.cos(longitude),
  ).multiplyScalar(radius * MARKER_RADIUS_MULTIPLIER).applyMatrix4(planetMesh.matrixWorld);
  const centre = planetMesh.getWorldPosition(new THREE.Vector3());
  const cameraPosition = camera.getWorldPosition(new THREE.Vector3());
  const normal = surface.clone().sub(centre).normalize();
  const visible = normal.dot(cameraPosition.sub(surface).normalize()) > 0;
  const projected = surface.project(camera);
  return { xPercent: (projected.x + 1) * 50, yPercent: (1 - projected.y) * 50,
    visible: visible && projected.z >= -1 && projected.z <= 1 &&
      projected.x >= -1 && projected.x <= 1 && projected.y >= -1 && projected.y <= 1 };
}

export function isColonizationPlanetId(id: string | null): id is ColonizationPlanetId {
  return id === 'mars' || id === 'venus';
}
