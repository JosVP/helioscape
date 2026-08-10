import type { MoonVisualData } from '@app/core/models';
import * as THREE from 'three';

/** Creates a deterministic moon mesh; irregular bodies keep their measured axis ratios. */
export function createMoonGeometry(id: string, visual: MoonVisualData): THREE.BufferGeometry {
  const geometry = visual.shape === 'irregular'
    ? createIrregularGeometry(id, visual.visualRadius)
    : new THREE.SphereGeometry(visual.visualRadius, 32, 24);
  geometry.scale(visual.axisScale[0], visual.axisScale[1], visual.axisScale[2]);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function createIrregularGeometry(id: string, radius: number): THREE.IcosahedronGeometry {
  const geometry = new THREE.IcosahedronGeometry(radius, 3);
  const positions = geometry.attributes['position'];
  if (!positions) return geometry;
  const seed = [...id].reduce((sum, character) => sum + character.charCodeAt(0), 0);
  const vertex = new THREE.Vector3();
  for (let index = 0; index < positions.count; index += 1) {
    vertex.fromBufferAttribute(positions, index);
    // PolyhedronGeometry duplicates vertices per face. Position-based noise gives each
    // copy of a shared corner the same displacement, keeping the surface watertight.
    const noise = sampleSurfaceNoise(vertex, radius, seed) * 0.055;
    vertex.multiplyScalar(1 + noise);
    positions.setXYZ(index, vertex.x, vertex.y, vertex.z);
  }
  positions.needsUpdate = true;
  return geometry;
}

function sampleSurfaceNoise(vertex: THREE.Vector3, radius: number, seed: number): number {
  const scale = radius > 0 ? 1 / radius : 1;
  const x = vertex.x * scale;
  const y = vertex.y * scale;
  const z = vertex.z * scale;
  return Math.sin(
    x * 18.37 + y * 31.73 + z * 47.11 + seed * 0.137,
  );
}
