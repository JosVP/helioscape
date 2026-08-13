import { signal } from '@angular/core';
import * as THREE from 'three';
import type { ColonizationPlanetId, RegionCoordinates } from '@app/core/models';
import type { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import type { DataService } from '@app/core/services/data.service';
import type { GameStateService } from '@app/core/services/game-state.service';
import { getRelevantColonizationRegions } from '@app/core/systems/colonization/colonization-region-availability';
import type { ColonizationMarkerKind, ColonizationMarkerView } from './orrery-colonization-marker.model';
import { OrreryColonizationSurfaceController } from './orrery-colonization-surface-controller';
import type { ColonizationSurfacePalette } from './orrery-colonization-surface.model';
import { findSurfaceProjection } from './orrery-colonization-surface-selection';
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
  private readonly surfaces: OrreryColonizationSurfaceController;

  constructor(
    private readonly data: DataService,
    private readonly gameState: GameStateService,
    private readonly uiState: ColonizationUiStateService,
    private readonly collections: OrreryPlanetCollections,
    private readonly getCamera: () => THREE.Camera,
    private readonly getSelectedPlanetId: () => string | null,
  ) { this.surfaces = new OrreryColonizationSurfaceController(collections); }

  configureSurfacePalette(palette: ColonizationSurfacePalette): void {
    this.surfaces.configurePalette(palette);
  }

  update(): void {
    const planetId = this.uiState.activePlanetId();
    const focusedPlanetId = this.getSelectedPlanetId();
    const selectedRegionId = this.uiState.selectedRegionId();
    const selectedPhaseId = this.uiState.selectedProjectionPhaseId();
    const pathVariant = this.uiState.projectionPathVariant();
    const colonization = this.gameState.colonization();
    const terraforming = this.gameState.terraforming();
    const gameYear = this.gameState.gameYear();
    const focusedDefinition = isColonizationPlanetId(focusedPlanetId)
      ? this.data.getColonizationPlanet(focusedPlanetId) : null;
    const focusedState = isColonizationPlanetId(focusedPlanetId)
      ? colonization[focusedPlanetId] : null;
    this.surfaces.update({ focusedPlanetId, activeModePlanetId: planetId, selectedRegionId,
      currentPhaseId: focusedPlanetId ? terraforming[focusedPlanetId]?.currentPhaseId ?? null : null,
      gameYear, definition: focusedDefinition, state: focusedState });
    if (!planetId || focusedPlanetId !== planetId) {
      if (this.markerViews().length > 0) this.markerViews.set([]);
      return;
    }
    const mesh = this.collections.planetMeshes.get(planetId);
    const config = PLANET_ORBITS[planetId];
    if (!mesh || !config) return;
    mesh.updateWorldMatrix(true, false);
    const state = colonization[planetId];
    const views = getRelevantColonizationRegions(
      this.data.getColonizationPlanet(planetId), state).flatMap((region) => {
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
      const projected = findSurfaceProjection(region, selectedPhaseId, pathVariant);
      const projectionOverlay = projected?.surfaceState ?? (selectedPhaseId ? 'unavailable' : null);
      return [{ regionId: region.id, label: region.displayName,
        ariaLabel: `${region.displayName}, ${status}${projectionOverlay
          ? `, projected surface ${projectionOverlay.replace('_', ' ')}` : ''}. Select region.`, kind,
        xPercent: projection.xPercent, yPercent: projection.yPercent,
        selected: selectedRegionId === region.id, projectionOverlay } satisfies ColonizationMarkerView];
    });
    this.markerViews.set(views);
  }

  clear(): void {
    this.markerViews.set([]);
    this.surfaces.clear();
  }

  inspectSurfaceResources(): ReturnType<OrreryColonizationSurfaceController['inspect']> {
    return this.surfaces.inspect();
  }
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
