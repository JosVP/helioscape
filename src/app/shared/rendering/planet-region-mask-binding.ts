import type { PlanetRegionOverlayStyle, PlanetSurfaceMaterial } from './planet-surface.types';
import { createPlanetRegionMaskTexture, MAX_PLANET_REGION_MASK_SLOT }
  from './planet-region-mask-texture';
import type { PlanetRegionMaskTextureData } from './planet-region-mask-texture';

export function updatePlanetSurfaceRegionMask(material: PlanetSurfaceMaterial,
  source: PlanetRegionMaskTextureData | null): void {
  const previous = material.uniforms.uRegionMaskTexture.value;
  const baseTexture = material.uniforms.uBaseTexture.value;
  if (source === null) {
    material.uniforms.uRegionMaskTexture.value = baseTexture;
    material.uniforms.uHasRegionMask.value = false;
  } else {
    material.uniforms.uRegionMaskTexture.value = createPlanetRegionMaskTexture(source);
    material.uniforms.uHasRegionMask.value = true;
  }
  if (previous !== baseTexture) previous.dispose();
}

export function updatePlanetSurfaceRegionOverlay(material: PlanetSurfaceMaterial,
  style: PlanetRegionOverlayStyle): void {
  validateSlot(style.selectedSlot);
  validateSlot(style.hoveredSlot);
  validateOpacity(style.boundaryOpacity);
  validateOpacity(style.selectedOpacity);
  validateOpacity(style.hoveredOpacity);
  if (!Number.isFinite(style.boundaryWidthPixels) || style.boundaryWidthPixels <= 0) {
    throw new RangeError('Region boundary width must be positive and finite');
  }
  material.uniforms.uRegionOverlayEnabled.value = style.enabled;
  material.uniforms.uSelectedRegionSlot.value = style.selectedSlot ?? -1;
  material.uniforms.uHoveredRegionSlot.value = style.hoveredSlot ?? -1;
  material.uniforms.uRegionBoundaryColor.value.set(style.boundaryColor);
  material.uniforms.uRegionSelectedColor.value.set(style.selectedColor);
  material.uniforms.uRegionHoveredColor.value.set(style.hoveredColor);
  material.uniforms.uRegionBoundaryOpacity.value = style.boundaryOpacity;
  material.uniforms.uRegionBoundaryWidth.value = style.boundaryWidthPixels;
  material.uniforms.uRegionSelectedOpacity.value = style.selectedOpacity;
  material.uniforms.uRegionHoveredOpacity.value = style.hoveredOpacity;
}

function validateSlot(slot: number | null): void {
  if (slot !== null && (!Number.isSafeInteger(slot) ||
      slot < 1 || slot > MAX_PLANET_REGION_MASK_SLOT)) {
    throw new RangeError('Region mask slots must be in the packed 16-bit range');
  }
}

function validateOpacity(opacity: number): void {
  if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) {
    throw new RangeError('Region overlay opacity must be between zero and one');
  }
}
