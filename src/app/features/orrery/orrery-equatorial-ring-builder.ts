import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import { loadOrrerySvgTexture } from './orrery-textures';

const CONDUCTOR_SEGMENT_COUNT = 16;
const SERVICE_NODE_COUNT = 4;

export function buildEquatorialRing(preset: OrreryInfrastructurePreset): THREE.Group {
  const group = new THREE.Group();
  group.name = `infrastructure-${preset.id}`;
  group.userData['anchorId'] = preset.anchorId;
  group.userData['visualModel'] = preset.visualModel;
  const textures = preset.equatorialRingTextures;
  const conductorMaterial = texturedMaterial(
    textures?.conductor ?? preset.panelTexture,
    'conductor',
    '#74dcf3'
  );
  const serviceMaterial = texturedMaterial(
    textures?.serviceNode ?? preset.panelTexture,
    'service-node',
    preset.color
  );
  const radiatorMaterial = texturedMaterial(
    textures?.radiator ?? preset.panelTexture,
    'radiator',
    '#d5edf2'
  );
  const ring = new THREE.Group();
  ring.name = 'equatorial-conductor-loop';
  ring.rotation.x = Math.PI / 2;
  for (let index = 0; index < CONDUCTOR_SEGMENT_COUNT; index += 1) {
    const segment = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.02, 6, 12, Math.PI / 8 - 0.008),
      conductorMaterial
    );
    segment.name = `equatorial-conductor-segment-${index}`;
    segment.rotation.z = (index * Math.PI) / 8 + 0.004;
    ring.add(segment);
  }
  for (let index = 0; index < SERVICE_NODE_COUNT; index += 1) {
    ring.add(buildServiceNode(index, serviceMaterial, radiatorMaterial));
  }
  group.add(ring);
  return group;
}

function buildServiceNode(
  index: number,
  serviceMaterial: THREE.MeshBasicMaterial,
  radiatorMaterial: THREE.MeshBasicMaterial
): THREE.Group {
  const angle = (index * Math.PI) / 2;
  const node = new THREE.Group();
  node.name = `equatorial-service-node-${index}`;
  node.position.set(Math.cos(angle), Math.sin(angle), 0);
  node.rotation.z = angle;
  const body = mesh(new THREE.BoxGeometry(0.09, 0.055, 0.07), serviceMaterial, 'service-node-body');
  const radiator = mesh(
    new THREE.BoxGeometry(0.07, 0.012, 0.16),
    radiatorMaterial,
    'service-node-radiator'
  );
  radiator.position.x = 0.065;
  node.add(body, radiator);
  return node;
}

function texturedMaterial(path: string, label: string, color: string): THREE.MeshBasicMaterial {
  const map =
    typeof document === 'undefined' ? new THREE.Texture() : loadOrrerySvgTexture(path, label);
  const material = new THREE.MeshBasicMaterial({ color, map });
  material.userData['texturePath'] = path;
  return material;
}

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, name: string): THREE.Mesh {
  const result = new THREE.Mesh(geometry, material);
  result.name = name;
  return result;
}
