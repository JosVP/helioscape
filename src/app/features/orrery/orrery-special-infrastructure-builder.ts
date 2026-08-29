import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import { buildDysonRelay } from './orrery-dyson-relay-builder';
import { buildEquatorialRing } from './orrery-equatorial-ring-builder';
import { buildMagneticUmbrella } from './orrery-magnetic-umbrella-builder';
import { loadOrrerySvgTexture } from './orrery-textures';

export function buildSpecialInfrastructure(preset: OrreryInfrastructurePreset): THREE.Group | null {
  if (!preset.visualModel) return null;
  if (preset.visualModel === 'dyson-relay') return buildDysonRelay(preset);
  if (preset.visualModel === 'equatorial-ring') return buildEquatorialRing(preset);
  if (preset.visualModel === 'magnetic-umbrella') return buildMagneticUmbrella(preset);
  const group = createRoot(preset);
  const panelMaterial = createPanelMaterial(preset);
  const chassis = new THREE.MeshBasicMaterial({ color: preset.color });
  if (preset.visualModel === 'skyhook') buildSkyhook(group, chassis, panelMaterial);
  else if (preset.visualModel === 'shade-array') buildShadeArray(group, chassis, panelMaterial);
  else buildMirrorArray(group, chassis, panelMaterial);
  return group;
}

function createRoot(preset: OrreryInfrastructurePreset): THREE.Group {
  const group = new THREE.Group();
  group.name = `infrastructure-${preset.id}`;
  group.userData['anchorId'] = preset.anchorId;
  group.userData['visualModel'] = preset.visualModel;
  return group;
}

function createPanelMaterial(preset: OrreryInfrastructurePreset): THREE.MeshBasicMaterial {
  const texture =
    typeof document === 'undefined'
      ? new THREE.Texture()
      : loadOrrerySvgTexture(preset.panelTexture, preset.id);
  return new THREE.MeshBasicMaterial({ map: texture, color: '#ffffff' });
}

function buildSkyhook(
  group: THREE.Group,
  chassis: THREE.MeshBasicMaterial,
  accent: THREE.MeshBasicMaterial
): void {
  const tether = mesh(new THREE.CylinderGeometry(0.025, 0.025, 4.2, 6), chassis, 'skyhook-tether');
  tether.position.y = -1.55;
  const hub = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.3, 10), chassis, 'skyhook-hub');
  hub.rotation.x = Math.PI / 2;
  const habitat = mesh(new THREE.TorusGeometry(0.48, 0.08, 6, 16), accent, 'skyhook-habitat');
  habitat.rotation.x = Math.PI / 2;
  const counterweight = mesh(
    new THREE.OctahedronGeometry(0.38, 0),
    chassis,
    'skyhook-counterweight'
  );
  counterweight.position.y = 1.15;
  const captureTip = mesh(new THREE.ConeGeometry(0.22, 0.55, 6), accent, 'skyhook-capture-tip');
  captureTip.position.y = -3.7;
  captureTip.rotation.z = Math.PI;
  group.add(tether, hub, habitat, counterweight, captureTip);
}

function buildMirrorArray(
  group: THREE.Group,
  chassis: THREE.MeshBasicMaterial,
  panelMaterial: THREE.MeshBasicMaterial
): void {
  const positions = [
    [-1.05, 0],
    [-0.52, 0.9],
    [0.52, 0.9],
    [1.05, 0],
    [0.52, -0.9],
    [-0.52, -0.9],
    [0, 0],
  ] as const;
  positions.forEach(([x, z], index) => {
    const panel = mesh(
      new THREE.CylinderGeometry(0.48, 0.48, 0.025, 6),
      panelMaterial,
      `mirror-panel-${index}`
    );
    panel.position.set(x, 0, z);
    panel.rotation.y = ((index % 3) - 1) * 0.12;
    group.add(panel);
  });
  const spine = mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.25, 6), chassis, 'array-spine');
  spine.rotation.z = Math.PI / 2;
  const mast = mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.9, 6), chassis, 'array-mast');
  mast.rotation.x = Math.PI / 2;
  const hub = mesh(new THREE.OctahedronGeometry(0.2, 0), chassis, 'array-hub');
  group.add(spine, mast, hub);
}

function buildShadeArray(
  group: THREE.Group,
  chassis: THREE.MeshBasicMaterial,
  panelMaterial: THREE.MeshBasicMaterial
): void {
  panelMaterial.side = THREE.DoubleSide;
  const ringCount = 7;
  const shadeRadius = 4.2;
  const bandWidth = shadeRadius / ringCount;
  const overlap = 0.025;
  for (let ring = 0; ring < ringCount; ring += 1) {
    const innerRadius = Math.max(0, ring * bandWidth - overlap);
    const outerRadius = Math.min(shadeRadius, (ring + 1) * bandWidth + overlap);
    const slatMaterial = panelMaterial.clone();
    slatMaterial.color.set(ring % 2 === 0 ? '#f4f7f8' : '#c7d0d4');
    const slat = mesh(
      buildCurvedAnnularSlat(innerRadius, outerRadius, shadeRadius, 1.05),
      slatMaterial,
      `shade-slat-${ring}`
    );
    slat.position.y = ring * 0.006;
    group.add(slat);
  }
  const rim = mesh(new THREE.TorusGeometry(shadeRadius, 0.025, 5, 64), chassis, 'shade-rim');
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -1.05;
  group.add(rim);
  for (const side of [-1, 1]) {
    const support = new THREE.Group();
    support.name = `shade-support-reflector-${side < 0 ? 'left' : 'right'}`;
    support.position.x = side * 1.8;
    support.rotation.z = side * 0.38;
    const supportDisc = mesh(
      new THREE.CircleGeometry(1.15, 32),
      panelMaterial.clone(),
      'shade-support-disc'
    );
    supportDisc.rotation.x = -Math.PI / 2;
    const supportRim = mesh(
      new THREE.TorusGeometry(1.15, 0.04, 5, 32),
      chassis,
      'shade-support-rim'
    );
    supportRim.rotation.x = Math.PI / 2;
    support.add(supportDisc, supportRim);
    group.add(support);
  }
}

function buildCurvedAnnularSlat(
  innerRadius: number,
  outerRadius: number,
  shadeRadius: number,
  depth: number
): THREE.BufferGeometry {
  const angularSegments = 64;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let index = 0; index <= angularSegments; index += 1) {
    const angle = (index / angularSegments) * Math.PI * 2;
    for (const radius of [innerRadius, outerRadius]) {
      positions.push(
        Math.cos(angle) * radius,
        -depth * (radius / shadeRadius) ** 2,
        Math.sin(angle) * radius
      );
      uvs.push(
        0.5 + (Math.cos(angle) * radius) / (shadeRadius * 2),
        0.5 + (Math.sin(angle) * radius) / (shadeRadius * 2)
      );
    }
    if (index === angularSegments) continue;
    const offset = index * 2;
    indices.push(offset, offset + 2, offset + 1, offset + 2, offset + 3, offset + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.userData['innerRadius'] = innerRadius;
  geometry.userData['outerRadius'] = outerRadius;
  return geometry;
}

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, name: string): THREE.Mesh {
  const result = new THREE.Mesh(geometry, material);
  result.name = name;
  return result;
}
