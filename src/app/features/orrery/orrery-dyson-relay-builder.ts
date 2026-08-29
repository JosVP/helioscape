import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import { loadOrrerySvgTexture } from './orrery-textures';

export function buildDysonRelay(preset: OrreryInfrastructurePreset): THREE.Group {
  const group = new THREE.Group();
  group.name = `infrastructure-${preset.id}`;
  group.userData['anchorId'] = preset.anchorId;
  group.userData['visualModel'] = preset.visualModel;
  const textures = preset.dysonRelayTextures;
  const receiverMaterial = texturedMaterial(
    textures?.receiver ?? preset.panelTexture,
    'dyson-relay-receiver'
  );
  const coreMaterial = texturedMaterial(textures?.core ?? preset.panelTexture, 'dyson-relay-core');
  const emitterMaterial = texturedMaterial(
    textures?.emitter ?? preset.panelTexture,
    'dyson-relay-emitter'
  );
  const radiatorMaterial = texturedMaterial(
    textures?.radiator ?? preset.panelTexture,
    'dyson-relay-radiator'
  );

  const receiver = mesh(
    new THREE.CylinderGeometry(0.72, 0.5, 0.12, 20, 1, false),
    receiverMaterial,
    'dyson-relay-receiver'
  );
  receiver.position.y = 0.42;
  const core = mesh(
    new THREE.CylinderGeometry(0.28, 0.34, 0.62, 10),
    coreMaterial,
    'dyson-relay-core'
  );
  const emitter = mesh(
    new THREE.CylinderGeometry(0.2, 0.1, 0.48, 16),
    emitterMaterial,
    'dyson-relay-emitter'
  );
  emitter.position.x = 0.48;
  emitter.rotation.z = -Math.PI / 2;
  const emitterAperture = mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.035, 16),
    emitterMaterial,
    'dyson-relay-emitter-aperture'
  );
  emitterAperture.position.x = 0.73;
  emitterAperture.rotation.z = Math.PI / 2;
  const emitterMount = new THREE.Group();
  emitterMount.name = 'dyson-relay-emitter-mount';
  emitterMount.add(emitter, emitterAperture);

  for (const side of [-1, 1]) {
    const radiator = mesh(
      new THREE.BoxGeometry(0.48, 0.035, 0.7),
      radiatorMaterial,
      `dyson-relay-radiator-${side < 0 ? 'left' : 'right'}`
    );
    radiator.position.z = side * 0.62;
    group.add(radiator);
  }
  group.add(receiver, core, emitterMount);
  return group;
}

function texturedMaterial(path: string, label: string): THREE.MeshBasicMaterial {
  const map =
    typeof document === 'undefined' ? new THREE.Texture() : loadOrrerySvgTexture(path, label);
  const material = new THREE.MeshBasicMaterial({ color: '#ffffff', map });
  material.userData['texturePath'] = path;
  return material;
}

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, name: string): THREE.Mesh {
  const result = new THREE.Mesh(geometry, material);
  result.name = name;
  return result;
}
