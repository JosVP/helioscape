import type { ColonizationRegionDefinition } from '@app/core/models';
import * as THREE from 'three';
import { anchorColonizationSurface, getColonizationSurfaceScale }
  from './orrery-colonization-surface-anchor';
import { COLONIZATION_SURFACE_GEOMETRY } from './orrery-colonization-surface.config';
import type { ColonizationContourResource,
  ColonizationSurfacePalette } from './orrery-colonization-surface.model';

export function buildColonizationContour(region: ColonizationRegionDefinition, radius: number,
  kind: 'candidate' | 'selected', palette: ColonizationSurfacePalette): ColonizationContourResource {
  const material = new THREE.MeshBasicMaterial({
    color: kind === 'selected' ? palette.selectedContour : palette.candidateContour,
    transparent: true,
    opacity: kind === 'selected' ? 0.92 : 0.48,
    depthTest: true,
    depthWrite: false,
    side: THREE.FrontSide,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(new THREE.RingGeometry(
    COLONIZATION_SURFACE_GEOMETRY.contourInnerRadius, 1,
    COLONIZATION_SURFACE_GEOMETRY.contourSegments), material);
  const group = new THREE.Group();
  group.name = `colonization-${kind}-contour-${region.id}`;
  group.add(mesh);
  anchorColonizationSurface(group, region.center, radius,
    COLONIZATION_SURFACE_GEOMETRY.contourOffset, region.surfaceVisual.bounds.rotationDegrees);
  const scale = getColonizationSurfaceScale(region.surfaceVisual.bounds, radius);
  group.scale.set(scale.x, scale.y, 1);
  return { group, material, kind };
}
