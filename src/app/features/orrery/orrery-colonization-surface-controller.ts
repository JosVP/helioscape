import type { ColonizationRegionDefinition, OrdinarySettlementRecord } from '@app/core/models';
import * as THREE from 'three';
import { getPopulationDevelopmentStage } from '@app/core/systems/colonization/colonization-growth';
import { buildColonizationSurface,
  updateColonizationSurfaceYear } from './orrery-colonization-surface-builder';
import { disposeColonizationSurfaceObject } from './orrery-colonization-surface-disposal';
import type { ColonizationSurfaceFrame,
  ColonizationSurfaceInspection, ColonizationSurfacePalette,
  ColonizationSurfaceResource } from './orrery-colonization-surface.model';
import { findSurfaceProjection, getColonizationSurfaceSignature,
  getColonizationSurfaceYearValues,
  selectColonizationSurfaceDescriptor } from './orrery-colonization-surface-selection';
import type { OrreryPlanetCollections } from './orrery-planets';
import { PLANET_ORBITS } from './orrery-scene.config';
import { OrreryRegionMaskController } from './orrery-region-mask-controller';
import { transportClaims } from '@app/core/systems/colonization/settler-transport-target';
import { OrreryColonizationNetworkController } from './orrery-colonization-network-controller';
import { updateColonizationNightLights } from './orrery-colonization-night-lights';
import { OrreryVenusProvisionalNetwork } from './orrery-venus-provisional-network';
import type { PlanetSurfaceMaterial } from '@app/shared/rendering/planet-surface.types';

export class OrreryColonizationSurfaceController {
  private readonly surfaces = new Map<string, ColonizationSurfaceResource>();
  private palette: ColonizationSurfacePalette | null = null;
  private lastFrame: ColonizationSurfaceFrame | null = null;
  private lastMesh: THREE.Mesh | undefined;
  private lastMaterial: PlanetSurfaceMaterial | undefined;
  private readonly regionMasks: OrreryRegionMaskController;
  private readonly network = new OrreryColonizationNetworkController();
  private readonly venusNetwork = new OrreryVenusProvisionalNetwork();

  constructor(private readonly collections: OrreryPlanetCollections) {
    this.regionMasks = new OrreryRegionMaskController(collections);
  }

  configurePalette(palette: ColonizationSurfacePalette): void {
    this.clear();
    this.palette = palette;
    this.regionMasks.configurePalette(palette);
  }

  update(frame: ColonizationSurfaceFrame): void {
    const mesh = frame.focusedPlanetId
      ? this.collections.planetMeshes.get(frame.focusedPlanetId) : undefined;
    const material = frame.focusedPlanetId
      ? this.collections.planetMaterials.get(frame.focusedPlanetId) : undefined;
    if (this.lastMesh === mesh && this.lastMaterial === material && this.isUnchanged(frame)) {
      this.updateNightLights(frame);
      return;
    }
    this.lastMesh = mesh;
    this.lastMaterial = material;
    this.lastFrame = frame;
    this.regionMasks.update(frame.focusedPlanetId, frame.activeModePlanetId, frame.geography,
      frame.selectedRegionId, frame.hoveredRegionId, frame.state, frame.suggestionsDismissed,
      frame.transportSource && isSurfacePlanet(frame.focusedPlanetId)
        ? transportClaims(frame.transportSource, frame.focusedPlanetId) : []);
    if (!this.palette || !isSurfacePlanet(frame.focusedPlanetId) ||
        frame.definition?.planetId !== frame.focusedPlanetId ||
        frame.state?.planetId !== frame.focusedPlanetId) {
      this.clearResources();
      return;
    }
    const radius = PLANET_ORBITS[frame.focusedPlanetId]?.visualRadius;
    if (!mesh || radius === undefined) {
      this.clearResources();
      return;
    }
    this.reconcileSurfaces(mesh, radius, frame);
    this.updateNightLights(frame);
    if (frame.activeModePlanetId === frame.focusedPlanetId && frame.geography) {
      this.network.update(mesh, radius, frame.geography, Object.values(frame.state.settlements),
        frame.selectedSettlementId, frame.selectedRegionId, this.palette);
      if (frame.focusedPlanetId === 'venus') {
        this.venusNetwork.update(mesh, radius, frame.geography, frame.atmosphericSites ?? [],
          Object.values(frame.state.settlements),
          Object.values(frame.state.terminatorCities), frame.state.cloudSettlementOperatingStates,
          frame.selectedSettlementId, this.palette, frame.gameYear, frame.terraforming,
          frame.definition.cloudSettlements);
      } else {
        this.venusNetwork.clear();
      }
    } else {
      this.network.clear();
      this.venusNetwork.clear();
    }
  }

  inspect(): ColonizationSurfaceInspection {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    this.surfaces.forEach((resource) => {
      resource.group.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points ||
            object instanceof THREE.Line) {
          geometries.add(object.geometry);
          const entries = Array.isArray(object.material) ? object.material : [object.material];
          entries.forEach((material) => materials.add(material));
        }
      });
    });
    return { settlementIds: [...this.surfaces.keys()],
      geometries: geometries.size, materials: materials.size };
  }

  clear(): void {
    this.clearResources();
    this.regionMasks.dispose();
    this.lastFrame = null;
    this.lastMesh = undefined;
    this.lastMaterial = undefined;
  }

  getRegionMask(planetId: string): ReturnType<OrreryRegionMaskController['getMask']> {
    return this.regionMasks.getMask(planetId);
  }

  private reconcileSurfaces(parent: THREE.Mesh, radius: number,
    frame: ColonizationSurfaceFrame): void {
    const activeIds = new Set<string>();
    const settlements = Object.values(frame.state?.settlements ?? {});
    for (const settlement of settlements) {
      if (settlement.kind !== 'ordinary') continue;
      const region = getSurfaceRegion(frame, settlement);
      if (!region) continue;
      activeIds.add(settlement.id);
      const projection = findSurfaceProjection(region, frame.currentPhaseId);
      const stage = getPopulationDevelopmentStage(settlement.population, frame.developmentStages);
      const baseDescriptor = selectColonizationSurfaceDescriptor(region, settlement, stage, projection);
      const anchor = frame.geography?.boundaries.find(item => item.regionId === region.id)
        ?.interiorAnchor;
      const descriptor = anchor ? { ...baseDescriptor,
        coordinates: { latitude: anchor[1], longitude: anchor[0] } } : baseDescriptor;
      const signature = getColonizationSurfaceSignature(descriptor);
      let resource = this.surfaces.get(settlement.id);
      if (!resource || resource.signature !== signature || resource.group.parent !== parent) {
        if (resource) disposeColonizationSurfaceObject(resource.group);
        resource = buildColonizationSurface(descriptor, radius, this.paletteValue());
        parent.add(resource.group);
        this.surfaces.set(settlement.id, resource);
      }
      updateColonizationSurfaceYear(resource, getColonizationSurfaceYearValues(
        descriptor.foundedYear, frame.gameYear, settlement.population));
    }
    for (const [id, resource] of this.surfaces) {
      if (activeIds.has(id)) continue;
      disposeColonizationSurfaceObject(resource.group);
      this.surfaces.delete(id);
    }
  }

  private clearResources(): void {
    this.surfaces.forEach((resource) => disposeColonizationSurfaceObject(resource.group));
    this.surfaces.clear();
    this.regionMasks.clear();
    this.network.clear();
    this.venusNetwork.clear();
  }

  private updateNightLights(frame: ColonizationSurfaceFrame): void {
    if (!frame.focusedPlanetId) return;
    const mesh = this.collections.planetMeshes.get(frame.focusedPlanetId);
    const material = this.collections.planetMaterials.get(frame.focusedPlanetId);
    if (mesh && material) {
      updateColonizationNightLights(mesh, material, this.surfaces);
    }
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
      previous.selectedSettlementId === frame.selectedSettlementId &&
      previous.suggestionsDismissed === frame.suggestionsDismissed &&
      previous.transportSource === frame.transportSource &&
      previous.hoveredRegionId === frame.hoveredRegionId &&
      previous.currentPhaseId === frame.currentPhaseId && previous.gameYear === frame.gameYear &&
      previous.terraforming === frame.terraforming &&
      previous.definition === frame.definition && previous.state === frame.state &&
      previous.geography === frame.geography && previous.atmosphericSites === frame.atmosphericSites;
  }
}

function isSurfacePlanet(id: string | null): id is 'mars' | 'venus' {
  return id === 'mars' || id === 'venus';
}

function getSurfaceRegion(frame: ColonizationSurfaceFrame,
  settlement: OrdinarySettlementRecord): ColonizationRegionDefinition | null {
  return frame.definition?.regions.find((region) => region.id === settlement.regionId) ?? null;
}
