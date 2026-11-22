import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import { loadOrrerySvgTexture } from './orrery-textures';

const CANISTER_COUNT = 8;
const CO2_CANISTER_INDEXES = new Set([1, 5]);
const CANISTER_RADIUS = 0.24;
const CANISTER_LENGTH = 1.15;
const CANISTER_DISTANCE = 1.05;
const MODEL_AXIS = new THREE.Vector3(0, 1, 0);

export function buildVolatileDepot(preset: OrreryInfrastructurePreset): THREE.Group {
  const root = new THREE.Group();
  root.name = `infrastructure-${preset.id}`;
  root.userData['anchorId'] = preset.anchorId;
  root.userData['visualModel'] = preset.visualModel;

  const textures = preset.volatileDepotTextures;
  const structure = texturedMaterial(
    textures?.structure ?? preset.panelTexture,
    'volatile-depot-structure'
  );
  const hub = texturedMaterial(textures?.hub ?? preset.panelTexture, 'volatile-depot-hub');
  const co2 = texturedMaterial(textures?.co2Canister ?? preset.panelTexture, 'volatile-depot-co2');
  const nitrogen = texturedMaterial(
    textures?.nitrogenCanister ?? preset.panelTexture,
    'volatile-depot-nitrogen'
  );
  const radiator = texturedMaterial(
    textures?.radiator ?? preset.panelTexture,
    'volatile-depot-radiator'
  );
  const assembly = new THREE.Group();
  assembly.name = 'volatile-depot-assembly';
  addCentralHub(assembly, hub, structure);
  addCanisterRing(assembly, co2, nitrogen, structure);
  addRadiators(assembly, radiator, structure);
  addHandlingArm(assembly, structure);
  root.add(assembly);
  return root;
}

function addCentralHub(
  group: THREE.Group,
  hubMaterial: THREE.Material,
  structure: THREE.Material
): void {
  const hub = mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 0.78, 16),
    hubMaterial,
    'volatile-depot-transfer-hub'
  );
  hub.rotation.z = Math.PI / 2;
  const forwardDock = mesh(
    new THREE.TorusGeometry(0.34, 0.07, 6, 18),
    structure,
    'depot-docking-ring'
  );
  forwardDock.position.x = -0.48;
  forwardDock.rotation.y = Math.PI / 2;
  const control = mesh(
    new THREE.CylinderGeometry(0.29, 0.38, 0.5, 10),
    hubMaterial,
    'depot-control-module'
  );
  control.position.x = 0.58;
  control.rotation.z = Math.PI / 2;
  group.add(hub, forwardDock, control);
}

function addCanisterRing(
  group: THREE.Group,
  co2: THREE.Material,
  nitrogen: THREE.Material,
  structure: THREE.Material
): void {
  const canisterGeometry = new THREE.CylinderGeometry(
    CANISTER_RADIUS,
    CANISTER_RADIUS,
    CANISTER_LENGTH,
    12
  );
  for (let index = 0; index < CANISTER_COUNT; index += 1) {
    const angle = (index / CANISTER_COUNT) * Math.PI * 2;
    const direction = new THREE.Vector3(0, Math.cos(angle), Math.sin(angle));
    const isCo2 = CO2_CANISTER_INDEXES.has(index);
    const kind = isCo2 ? 'co2' : 'nitrogen';
    const canister = mesh(
      canisterGeometry,
      isCo2 ? co2 : nitrogen,
      `volatile-depot-${kind}-canister-${index}`
    );
    canister.position.copy(direction).multiplyScalar(CANISTER_DISTANCE);
    canister.quaternion.setFromUnitVectors(MODEL_AXIS, direction);
    const truss = mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.5, 6),
      structure,
      `volatile-depot-canister-truss-${index}`
    );
    truss.position.copy(direction).multiplyScalar(0.48);
    truss.quaternion.copy(canister.quaternion);
    group.add(canister, truss);
  }
}

function addRadiators(
  group: THREE.Group,
  radiator: THREE.Material,
  structure: THREE.Material
): void {
  for (const [index, angle] of [Math.PI / 8, Math.PI * 9 / 8].entries()) {
    const direction = new THREE.Vector3(0, Math.cos(angle), Math.sin(angle));
    const wing = new THREE.Group();
    wing.name = `volatile-depot-radiator-${index}`;
    wing.position.copy(direction).multiplyScalar(0.8);
    wing.quaternion.setFromUnitVectors(MODEL_AXIS, direction);
    const boom = mesh(new THREE.BoxGeometry(0.08, 0.55, 0.08), structure, 'radiator-boom');
    const panel = mesh(new THREE.BoxGeometry(0.06, 0.72, 0.64), radiator, 'radiator-panel');
    panel.position.y = 0.58;
    wing.add(boom, panel);
    group.add(wing);
  }
}

function addHandlingArm(group: THREE.Group, structure: THREE.Material): void {
  const arm = new THREE.Group();
  arm.name = 'depot-handling-arm';
  arm.position.set(-0.35, -0.35, 0.42);
  arm.rotation.z = -0.45;
  const boom = mesh(new THREE.BoxGeometry(0.8, 0.07, 0.07), structure, 'depot-handling-boom');
  boom.position.x = -0.36;
  const claw = mesh(
    new THREE.TorusGeometry(0.16, 0.035, 5, 12, Math.PI * 1.5),
    structure,
    'depot-claw'
  );
  claw.position.x = -0.78;
  claw.rotation.y = Math.PI / 2;
  arm.add(boom, claw);
  group.add(arm);
}

function texturedMaterial(path: string, label: string): THREE.MeshBasicMaterial {
  const map = typeof document === 'undefined' ? new THREE.Texture() : loadOrrerySvgTexture(path, label);
  const material = new THREE.MeshBasicMaterial({ color: '#ffffff', map });
  material.userData['texturePath'] = path;
  return material;
}

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, name: string): THREE.Mesh {
  const result = new THREE.Mesh(geometry, material);
  result.name = name;
  return result;
}
