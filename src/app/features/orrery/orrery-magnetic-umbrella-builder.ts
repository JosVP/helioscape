import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';

const COIL_SEGMENT_COUNT = 8;

export function buildMagneticUmbrella(preset: OrreryInfrastructurePreset): THREE.Group {
  const group = new THREE.Group();
  group.name = `infrastructure-${preset.id}`;
  group.userData['anchorId'] = preset.anchorId;
  group.userData['visualModel'] = preset.visualModel;
  const coilMaterial = new THREE.MeshBasicMaterial({ color: '#7ee8ff' });
  const chassisMaterial = new THREE.MeshBasicMaterial({ color: preset.color });
  const rotor = new THREE.Group();
  rotor.name = 'magnetic-umbrella-coil';
  rotor.rotation.x = Math.PI / 2;
  for (let index = 0; index < COIL_SEGMENT_COUNT; index += 1) {
    const segment = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.11, 8, 14, Math.PI / 4 - 0.055),
      coilMaterial
    );
    segment.name = `magnetic-coil-segment-${index}`;
    segment.rotation.z = (index * Math.PI) / 4 + 0.0275;
    rotor.add(segment);
  }
  const hub = mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.5, 12),
    chassisMaterial,
    'magnetic-hub'
  );
  const thrusters = new THREE.Group();
  thrusters.name = 'magnetic-station-keeping-thrusters';
  for (const side of [-1, 1]) {
    const pod = mesh(
      new THREE.ConeGeometry(0.16, 0.42, 6),
      chassisMaterial,
      `magnetic-thruster-${side < 0 ? 'left' : 'right'}`
    );
    pod.position.x = side * 0.62;
    pod.rotation.z = Math.PI;
    thrusters.add(pod);
  }
  group.add(rotor, hub, thrusters);
  return group;
}

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, name: string): THREE.Mesh {
  const result = new THREE.Mesh(geometry, material);
  result.name = name;
  return result;
}
