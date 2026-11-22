import * as THREE from 'three';

export const VENUS_SHADE_RADIUS = 4.2;

export function buildVenusShadePrimary(
  frontMaterial: THREE.MeshBasicMaterial,
  backMaterial: THREE.MeshBasicMaterial,
  name: string
): THREE.Group {
  const primary = new THREE.Group();
  primary.name = name;
  primary.rotation.x = Math.PI;
  const geometry = buildCurvedShadeSurface();
  const front = new THREE.Mesh(geometry, frontMaterial);
  front.name = 'venus-shade-front';
  const back = new THREE.Mesh(geometry, backMaterial);
  back.name = 'venus-shade-back';
  primary.add(front, back);
  return primary;
}

function buildCurvedShadeSurface(): THREE.BufferGeometry {
  const radialSegments = 10;
  const angularSegments = 64;
  const depth = 1.05;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let radial = 0; radial <= radialSegments; radial += 1) {
    const radius = (radial / radialSegments) * VENUS_SHADE_RADIUS;
    for (let angular = 0; angular <= angularSegments; angular += 1) {
      const angle = (angular / angularSegments) * Math.PI * 2;
      positions.push(
        Math.cos(angle) * radius,
        -depth * (radius / VENUS_SHADE_RADIUS) ** 2,
        Math.sin(angle) * radius
      );
      uvs.push(
        0.5 + (Math.cos(angle) * radius) / (VENUS_SHADE_RADIUS * 2),
        0.5 + (Math.sin(angle) * radius) / (VENUS_SHADE_RADIUS * 2)
      );
      if (radial === radialSegments || angular === angularSegments) continue;
      const rowWidth = angularSegments + 1;
      const offset = radial * rowWidth + angular;
      indices.push(
        offset,
        offset + rowWidth,
        offset + 1,
        offset + rowWidth,
        offset + rowWidth + 1,
        offset + 1
      );
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.userData['radius'] = VENUS_SHADE_RADIUS;
  geometry.userData['bowlDepth'] = depth;
  return geometry;
}
