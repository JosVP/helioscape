import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import { loadOrrerySvgTexture } from './orrery-textures';

const MIRROR_COUNT = 6;

export function buildMirrorArray(preset: OrreryInfrastructurePreset): THREE.Group {
  const group = new THREE.Group();
  group.name = `infrastructure-${preset.id}`;
  group.userData['anchorId'] = preset.anchorId;
  group.userData['visualModel'] = preset.visualModel;
  const textures = preset.mirrorArrayTextures;
  const membrane = material(textures?.membrane ?? preset.panelTexture, 'mirror-membrane');
  const backing = material(textures?.backing ?? preset.panelTexture, 'mirror-backing');
  const controlBus = material(textures?.controlBus ?? preset.panelTexture, 'mirror-control-bus');
  const frame = new THREE.MeshBasicMaterial({ color: preset.color });

  for (let index = 0; index < MIRROR_COUNT; index += 1) {
    const angle = (index / MIRROR_COUNT) * Math.PI * 2;
    const craft = buildMirrorCraft(index, membrane, backing, controlBus, frame);
    const ring = index % 2 === 0 ? 1.05 : 1.35;
    craft.position.set(Math.cos(angle) * ring, 0, Math.sin(angle) * ring);
    group.add(craft);
  }
  return group;
}

function buildMirrorCraft(
  index: number,
  membrane: THREE.Material,
  backing: THREE.Material,
  controlBus: THREE.Material,
  frame: THREE.Material
): THREE.Group {
  const craft = new THREE.Group();
  craft.name = `mirror-craft-${index}`;
  const front = mesh(new THREE.CircleGeometry(0.43, 8), membrane, 'mirror-membrane');
  front.position.y = 0.018;
  front.rotation.x = -Math.PI / 2;
  const rear = mesh(new THREE.CircleGeometry(0.43, 8), backing, 'mirror-backing');
  rear.position.y = -0.018;
  rear.rotation.x = Math.PI / 2;
  const rim = mesh(new THREE.TorusGeometry(0.43, 0.018, 4, 16), frame, 'mirror-rim');
  rim.rotation.x = Math.PI / 2;
  const bus = mesh(new THREE.BoxGeometry(0.16, 0.12, 0.24), controlBus, 'mirror-control-bus');
  bus.position.set(0, -0.11, 0.52);
  const mast = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 5), frame, 'mirror-mast');
  mast.position.set(0, -0.06, 0.31);
  mast.rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    const thruster = mesh(
      new THREE.ConeGeometry(0.035, 0.11, 5),
      controlBus,
      `mirror-trim-thruster-${side < 0 ? 'left' : 'right'}`
    );
    thruster.position.set(side * 0.12, -0.12, 0.52);
    thruster.rotation.z = (side * Math.PI) / 2;
    craft.add(thruster);
  }
  craft.add(front, rear, rim, mast, bus);
  return craft;
}

function material(path: string, label: string): THREE.MeshBasicMaterial {
  const map =
    typeof document === 'undefined' ? new THREE.Texture() : loadOrrerySvgTexture(path, label);
  const result = new THREE.MeshBasicMaterial({ color: '#ffffff', map, side: THREE.FrontSide });
  result.userData['texturePath'] = path;
  return result;
}

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, name: string): THREE.Mesh {
  const result = new THREE.Mesh(geometry, material);
  result.name = name;
  return result;
}
