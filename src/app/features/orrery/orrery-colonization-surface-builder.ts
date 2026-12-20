import * as THREE from 'three';
import { anchorColonizationSurface, getColonizationSurfaceScale }
  from './orrery-colonization-surface-anchor';
import { COLONIZATION_SURFACE_GEOMETRY } from './orrery-colonization-surface.config';
import type { ColonizationOpacityMaterial, ColonizationSurfaceDescriptor,
  ColonizationSurfacePalette, ColonizationSurfaceResource,
  ColonizationSurfaceYearValues } from './orrery-colonization-surface.model';
import { getColonizationSurfaceSignature } from './orrery-colonization-surface-selection';

export function buildColonizationSurface(descriptor: ColonizationSurfaceDescriptor,
  radius: number, palette: ColonizationSurfacePalette): ColonizationSurfaceResource {
  const group = new THREE.Group();
  group.name = `colonization-surface-${descriptor.settlementId}`;
  const opacityMaterials: ColonizationOpacityMaterial[] = [];
  const lightMaterials: THREE.PointsMaterial[] = [];
  if (!descriptor.marine) {
    addDisk(group, palette.urban, descriptor.footprintOpacity, 1, opacityMaterials);
    if (descriptor.overlays.includes('dense')) {
      addRing(group, 0.34, 0.58, palette.urban, 0.44, opacityMaterials);
    }
    if (descriptor.overlays.includes('agricultural')) addFields(group, palette, opacityMaterials);
    if (descriptor.overlays.includes('transport')) addTransport(group, palette, opacityMaterials);
    addMarks(group, descriptor.infrastructureMarks, palette.infrastructure,
      COLONIZATION_SURFACE_GEOMETRY.infrastructureSizeFactor, 0.86, opacityMaterials);
    if (descriptor.overlays.includes('protected_edge')) {
      addRing(group, 0.82, 1, palette.protectedEdge, 0.78, opacityMaterials);
    }
  }
  addLights(group, descriptor.lightMarks, radius, palette.lights, lightMaterials);
  const angularScale = getColonizationSurfaceScale(descriptor.bounds, radius);
  const baseScale = angularScale.multiplyScalar(descriptor.footprintScale);
  anchorColonizationSurface(group, descriptor.coordinates, radius,
    COLONIZATION_SURFACE_GEOMETRY.surfaceOffset, descriptor.bounds.rotationDegrees);
  group.scale.set(baseScale.x, baseScale.y, 1);
  return { group, signature: getColonizationSurfaceSignature(descriptor), descriptor,
    opacityMaterials, lightMaterials, baseScale, reveal: 0, lightIntensity: 0 };
}

export function updateColonizationSurfaceYear(resource: ColonizationSurfaceResource,
  values: ColonizationSurfaceYearValues): void {
  resource.reveal = values.reveal;
  resource.lightIntensity = values.lightIntensity;
  resource.group.scale.set(resource.baseScale.x * values.reveal,
    resource.baseScale.y * values.reveal, 1);
  resource.opacityMaterials.forEach((entry) => {
    entry.material.opacity = entry.opacity * values.reveal;
  });
  resource.lightMaterials.forEach((material) => { material.opacity = 0; });
}

function addDisk(group: THREE.Group, color: string, opacity: number, scale: number,
  entries: ColonizationOpacityMaterial[]): void {
  const material = surfaceMaterial(color, opacity);
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(scale,
    COLONIZATION_SURFACE_GEOMETRY.circleSegments), material);
  group.add(mesh);
  entries.push({ material, opacity });
}

function addRing(group: THREE.Group, inner: number, outer: number, color: string, opacity: number,
  entries: ColonizationOpacityMaterial[]): void {
  const material = surfaceMaterial(color, opacity);
  group.add(new THREE.Mesh(new THREE.RingGeometry(inner, outer,
    COLONIZATION_SURFACE_GEOMETRY.circleSegments), material));
  entries.push({ material, opacity });
}

function addFields(group: THREE.Group, palette: ColonizationSurfacePalette,
  entries: ColonizationOpacityMaterial[]): void {
  const material = surfaceMaterial(palette.fields, 0.62);
  const geometry = new THREE.RingGeometry(0.48, 0.88, 18, 1, 0.2, 1.8);
  group.add(new THREE.Mesh(geometry, material));
  entries.push({ material, opacity: 0.62 });
}

function addTransport(group: THREE.Group, palette: ColonizationSurfacePalette,
  entries: ColonizationOpacityMaterial[]): void {
  const material = surfaceMaterial(palette.transport, 0.72);
  const geometry = new THREE.PlaneGeometry(1.7,
    COLONIZATION_SURFACE_GEOMETRY.roadWidthFactor);
  const crossing = new THREE.Mesh(geometry, material);
  crossing.rotation.z = 0.45;
  crossing.position.z = 0.001;
  group.add(crossing);
  entries.push({ material, opacity: 0.72 });
}

function addMarks(group: THREE.Group, count: number, color: string, size: number, opacity: number,
  entries: ColonizationOpacityMaterial[]): void {
  const material = surfaceMaterial(color, opacity);
  for (let index = 0; index < count; index += 1) {
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(size, 6), material);
    mesh.position.set(-0.48 + index * 0.3, 0.12 + (index % 2) * 0.24, 0.002);
    group.add(mesh);
  }
  entries.push({ material, opacity });
}

function addLights(group: THREE.Group, count: number, radius: number, color: string,
  materials: THREE.PointsMaterial[]): void {
  const positions = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) {
    positions[index * 3] = -0.42 + (index % 4) * 0.28;
    positions[index * 3 + 1] = -0.3 + Math.floor(index / 4) * 0.3;
    positions[index * 3 + 2] = 0.004;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  // Max blending keeps the global texture and avoids adding overlapping light twice.
  const material = new THREE.PointsMaterial({ color, size: radius *
    COLONIZATION_SURFACE_GEOMETRY.lightSizeFactor, transparent: true, opacity: 1,
    depthTest: true, depthWrite: false, sizeAttenuation: true,
    blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    premultipliedAlpha: true, toneMapped: false });
  group.add(new THREE.Points(geometry, material));
  materials.push(material);
}

function surfaceMaterial(color: string, opacity: number): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: true,
    depthWrite: false, side: THREE.FrontSide, toneMapped: false });
}
