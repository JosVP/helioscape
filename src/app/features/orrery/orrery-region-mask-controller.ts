import type { PlanetColonizationState, PocGeographyMap } from '@app/core/models';
import { updatePlanetSurfaceRegionMask, updatePlanetSurfaceRegionOverlay } from '@app/shared/rendering/planet-region-mask-binding';
import type { OrreryRegionMask } from './orrery-region-mask.model';
import { buildOrreryRegionMask } from './orrery-region-mask-builder';
import type { OrreryPlanetCollections } from './orrery-planets';
import type { ColonizationSurfacePalette } from './orrery-colonization-surface.model';
import { OrreryRegionReachStyle } from './orrery-region-reach-style';
import type { PlanetSurfaceMaterial } from '@app/shared/rendering/planet-surface.types';
import type { OrdinaryReachReservation } from '@app/core/models/colonization-reach.model';

interface CachedRegionMask {
  readonly geography: PocGeographyMap;
  readonly mask: OrreryRegionMask;
}

export class OrreryRegionMaskController {
  private geography: PocGeographyMap | null = null;
  private mask: OrreryRegionMask | null = null;
  private planetId: string | null = null;
  private boundMaterial: PlanetSurfaceMaterial | null = null;
  private palette: ColonizationSurfacePalette | null = null;
  private reachStyle: OrreryRegionReachStyle | null = null;
  private readonly cache = new Map<string, CachedRegionMask>();

  constructor(private readonly collections: OrreryPlanetCollections) {}

  configurePalette(palette: ColonizationSurfacePalette): void {
    this.palette = palette;
  }

  update(focusedPlanetId: string | null, activeModePlanetId: string | null,
    geography: PocGeographyMap | null, selectedRegionId: string | null,
    hoveredRegionId: string | null, state: PlanetColonizationState | null = null,
    suggestionsDismissed = false, transportReservations: readonly OrdinaryReachReservation[] = []): void {
    if (!this.palette || !focusedPlanetId || activeModePlanetId !== focusedPlanetId ||
        geography?.planetId !== focusedPlanetId) {
      this.clear();
      return;
    }
    const material = this.collections.planetMaterials.get(focusedPlanetId);
    if (!material) {
      this.clear();
      return;
    }
    if (this.planetId !== focusedPlanetId || this.geography !== geography ||
        this.boundMaterial !== material) {
      this.clear();
      this.planetId = focusedPlanetId;
      this.geography = geography;
      this.boundMaterial = material;
      const cached = this.cache.get(focusedPlanetId);
      this.mask = cached?.geography === geography ? cached.mask
        : buildOrreryRegionMask(geography.id, geography.boundaries.map(boundary => ({
          id: boundary.regionId, geometry: boundary.geometry,
        })));
      this.cache.set(focusedPlanetId, { geography, mask: this.mask });
      updatePlanetSurfaceRegionMask(material, this.mask.createTextureData());
      const previous = material.uniforms.uRegionReachTexture.value;
      this.reachStyle = new OrreryRegionReachStyle(geography, this.mask.regionIds);
      material.uniforms.uRegionReachTexture.value = this.reachStyle.texture;
      material.uniforms.uRegionReachHeight.value = this.reachStyle.texture.image.height;
      if (previous !== material.uniforms.uBaseTexture.value) previous.dispose();
    }
    const palette = this.palette;
    if (!palette || !this.mask) throw new Error('Provisional region mask setup failed');
    if (state && this.reachStyle) this.reachStyle.update(state, suggestionsDismissed, transportReservations);
    material.uniforms.uHasRegionReach.value = !!state && !!this.reachStyle;
    updatePlanetSurfaceRegionOverlay(material, {
      enabled: true,
      selectedSlot: selectedRegionId ? this.mask.getSlot(selectedRegionId) ?? null : null,
      hoveredSlot: hoveredRegionId ? this.mask.getSlot(hoveredRegionId) ?? null : null,
      boundaryColor: palette.candidateContour,
      selectedColor: palette.selectedContour,
      hoveredColor: palette.protectedEdge,
      boundaryOpacity: 0.64,
      boundaryWidthPixels: palette.boundaryWidthPixels,
      selectedOpacity: 0.32,
      hoveredOpacity: 0.25,
    });
  }

  getMask(planetId: string): OrreryRegionMask | null {
    return this.planetId === planetId ? this.mask : null;
  }

  clear(): void {
    const material = this.boundMaterial;
    if (material) {
      updatePlanetSurfaceRegionMask(material, null);
      material.uniforms.uRegionOverlayEnabled.value = false;
      material.uniforms.uSelectedRegionSlot.value = -1;
      material.uniforms.uHoveredRegionSlot.value = -1;
      material.uniforms.uRegionReachTexture.value = material.uniforms.uBaseTexture.value;
      material.uniforms.uHasRegionReach.value = false;
    }
    this.reachStyle?.dispose();
    this.reachStyle = null;
    this.planetId = null;
    this.boundMaterial = null;
    this.geography = null;
    this.mask = null;
  }

  dispose(): void {
    this.clear();
    this.cache.clear();
  }
}
