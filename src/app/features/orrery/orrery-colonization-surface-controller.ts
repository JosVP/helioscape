import type { ColonizationRegionDefinition, SettlementState } from '@app/core/models';
import { getRelevantColonizationRegions } from '@app/core/systems/colonization/colonization-region-availability';
import * as THREE from 'three';
import { buildColonizationContour } from './orrery-colonization-contour-builder';
import { buildColonizationSurface,
  updateColonizationSurfaceYear } from './orrery-colonization-surface-builder';
import { disposeColonizationSurfaceObject } from './orrery-colonization-surface-disposal';
import type { ColonizationContourResource, ColonizationSurfaceFrame,
  ColonizationSurfaceInspection, ColonizationSurfacePalette,
  ColonizationSurfaceResource } from './orrery-colonization-surface.model';
import { findSurfaceProjection, getColonizationSurfaceSignature,
  getColonizationSurfaceYearValues,
  selectColonizationSurfaceDescriptor } from './orrery-colonization-surface-selection';
import type { OrreryPlanetCollections } from './orrery-planets';
import { PLANET_ORBITS } from './orrery-scene.config';

export class OrreryColonizationSurfaceController {
  private readonly surfaces = new Map<string, ColonizationSurfaceResource>();
  private readonly contours = new Map<string, ColonizationContourResource>();
  private palette: ColonizationSurfacePalette | null = null;
  private lastFrame: ColonizationSurfaceFrame | null = null;

  constructor(private readonly collections: OrreryPlanetCollections) {}

  configurePalette(palette: ColonizationSurfacePalette): void {
    this.clear();
    this.palette = palette;
  }

  update(frame: ColonizationSurfaceFrame): void {
    if (this.isUnchanged(frame)) return;
    this.lastFrame = frame;
    if (!this.palette || !isSurfacePlanet(frame.focusedPlanetId) ||
        frame.definition?.planetId !== frame.focusedPlanetId ||
        frame.state?.planetId !== frame.focusedPlanetId) {
      this.clearResources();
      return;
    }
    const mesh = this.collections.planetMeshes.get(frame.focusedPlanetId);
    const radius = PLANET_ORBITS[frame.focusedPlanetId]?.visualRadius;
    if (!mesh || radius === undefined) {
      this.clearResources();
      return;
    }
    this.reconcileSurfaces(mesh, radius, frame);
    if (frame.activeModePlanetId === frame.focusedPlanetId) this.reconcileContours(mesh, radius, frame);
    else this.clearContours();
  }

  inspect(): ColonizationSurfaceInspection {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    [...this.surfaces.values(), ...this.contours.values()].forEach((resource) => {
      resource.group.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points ||
            object instanceof THREE.Line) {
          geometries.add(object.geometry);
          const entries = Array.isArray(object.material) ? object.material : [object.material];
          entries.forEach((material) => materials.add(material));
        }
      });
    });
    return { settlementIds: [...this.surfaces.keys()], contourRegionIds: [...this.contours.keys()],
      geometries: geometries.size, materials: materials.size };
  }

  clear(): void {
    this.clearResources();
    this.lastFrame = null;
  }

  private reconcileSurfaces(parent: THREE.Mesh, radius: number,
    frame: ColonizationSurfaceFrame): void {
    const activeIds = new Set<string>();
    const settlements = Object.values(frame.state?.settlements ?? {});
    for (const settlement of settlements) {
      const region = getSurfaceRegion(frame, settlement);
      if (!region) continue;
      activeIds.add(settlement.id);
      const projection = findSurfaceProjection(region, frame.currentPhaseId);
      const descriptor = selectColonizationSurfaceDescriptor(region, settlement, projection);
      const signature = getColonizationSurfaceSignature(descriptor);
      let resource = this.surfaces.get(settlement.id);
      if (!resource || resource.signature !== signature) {
        if (resource) disposeColonizationSurfaceObject(resource.group);
        resource = buildColonizationSurface(descriptor, radius, this.paletteValue());
        parent.add(resource.group);
        this.surfaces.set(settlement.id, resource);
      }
      updateColonizationSurfaceYear(resource, getColonizationSurfaceYearValues(
        descriptor.stage, descriptor.foundedYear, frame.gameYear, descriptor.settlementId));
    }
    for (const [id, resource] of this.surfaces) {
      if (activeIds.has(id)) continue;
      disposeColonizationSurfaceObject(resource.group);
      this.surfaces.delete(id);
    }
  }

  private reconcileContours(parent: THREE.Mesh, radius: number,
    frame: ColonizationSurfaceFrame): void {
    const occupied = new Set(Object.values(frame.state?.settlements ?? {})
      .map((settlement) => settlement.regionId).filter((id): id is string => id !== null));
    const desired = new Map<string, 'candidate' | 'selected'>();
    const relevant = frame.definition && frame.state
      ? getRelevantColonizationRegions(frame.definition, frame.state) : [];
    for (const region of relevant) {
      if (frame.selectedRegionId === region.id) desired.set(region.id, 'selected');
      else if (!occupied.has(region.id)) desired.set(region.id, 'candidate');
    }
    for (const region of relevant) {
      const kind = desired.get(region.id);
      if (!kind) continue;
      const current = this.contours.get(region.id);
      if (current?.kind === kind) continue;
      if (current) disposeColonizationSurfaceObject(current.group);
      const resource = buildColonizationContour(region, radius, kind, this.paletteValue());
      parent.add(resource.group);
      this.contours.set(region.id, resource);
    }
    for (const [id, resource] of this.contours) {
      if (desired.has(id)) continue;
      disposeColonizationSurfaceObject(resource.group);
      this.contours.delete(id);
    }
  }

  private clearResources(): void {
    this.surfaces.forEach((resource) => disposeColonizationSurfaceObject(resource.group));
    this.surfaces.clear();
    this.clearContours();
  }

  private clearContours(): void {
    this.contours.forEach((resource) => disposeColonizationSurfaceObject(resource.group));
    this.contours.clear();
  }

  private paletteValue(): ColonizationSurfacePalette {
    if (!this.palette) throw new Error('Colonization surface palette is not configured');
    return this.palette;
  }

  private isUnchanged(frame: ColonizationSurfaceFrame): boolean {
    const previous = this.lastFrame;
    return previous !== null && previous.focusedPlanetId === frame.focusedPlanetId &&
      previous.activeModePlanetId === frame.activeModePlanetId &&
      previous.selectedRegionId === frame.selectedRegionId &&
      previous.currentPhaseId === frame.currentPhaseId && previous.gameYear === frame.gameYear &&
      previous.definition === frame.definition && previous.state === frame.state;
  }
}

function isSurfacePlanet(id: string | null): id is 'mars' | 'venus' {
  return id === 'mars' || id === 'venus';
}

function getSurfaceRegion(frame: ColonizationSurfaceFrame,
  settlement: SettlementState): ColonizationRegionDefinition | null {
  if (settlement.type !== 'surface' || !settlement.regionId) return null;
  return frame.definition?.regions.find((region) => region.id === settlement.regionId) ?? null;
}
