import * as THREE from 'three';
import { PLANET_ORBITS } from './orrery-scene.config';

export function getOrreryBodyVisualRadius(id: string, mesh: THREE.Mesh): number {
  const planetRadius = PLANET_ORBITS[id]?.visualRadius;
  if (planetRadius !== undefined) return planetRadius;
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
  return mesh.geometry.boundingSphere?.radius ?? 0.2;
}
