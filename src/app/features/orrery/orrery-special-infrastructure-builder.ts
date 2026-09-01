import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import { buildDysonRelay } from './orrery-dyson-relay-builder';
import { buildEquatorialRing } from './orrery-equatorial-ring-builder';
import { buildMagneticUmbrella } from './orrery-magnetic-umbrella-builder';
import { buildMirrorArray } from './orrery-mirror-array-builder';
import { buildOrbitalDeploymentNetwork } from './orrery-orbital-deployment-network-builder';
import { loadOrrerySvgTexture } from './orrery-textures';
import { buildVenusShadePrimary } from './orrery-venus-shade-builder';
import { buildVolatileDepot } from './orrery-volatile-depot-builder';

export const VENUS_SHADE_SUPPORT_SIDE_OFFSET = 2.8;
export const VENUS_SHADE_COOLING_SUPPORT_INWARD_OFFSET = 13;
export const VENUS_SHADE_DAY_NIGHT_SUPPORT_INWARD_OFFSET = 11.5;
export const VENUS_SHADE_COOLING_SUPPORT_ANGLE = 2.2;
export const VENUS_SHADE_DAY_NIGHT_SUPPORT_ANGLE = 1.4;

export function buildSpecialInfrastructure(preset: OrreryInfrastructurePreset): THREE.Group | null {
  if (!preset.visualModel) return null;
  if (preset.visualModel === 'dyson-relay') return buildDysonRelay(preset);
  if (preset.visualModel === 'equatorial-ring') return buildEquatorialRing(preset);
  if (preset.visualModel === 'magnetic-umbrella') return buildMagneticUmbrella(preset);
  if (preset.visualModel === 'mirror-array') return buildMirrorArray(preset);
  if (preset.visualModel === 'orbital-deployment-network') {
    return buildOrbitalDeploymentNetwork(preset);
  }
  if (preset.visualModel === 'volatile-depot') return buildVolatileDepot(preset);
  const group = createRoot(preset);
  const panelMaterial = createPanelMaterial(preset);
  const chassis = new THREE.MeshBasicMaterial({ color: preset.color });
  if (preset.visualModel === 'skyhook') buildSkyhook(group, chassis, panelMaterial);
  else if (preset.visualModel === 'shade-array' || preset.visualModel === 'day-night-regulator') {
    buildShadeArray(group, preset, chassis);
  } else return null;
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
  return createTexturedMaterial(preset.panelTexture, preset.id, THREE.FrontSide);
}

function createTexturedMaterial(
  path: string,
  label: string,
  side: THREE.Side
): THREE.MeshBasicMaterial {
  const map = typeof document === 'undefined' ? new THREE.Texture() : loadOrrerySvgTexture(path, label);
  const material = new THREE.MeshBasicMaterial({ map, color: '#ffffff', side });
  material.userData['texturePath'] = path;
  return material;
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

function buildShadeArray(
  group: THREE.Group,
  preset: OrreryInfrastructurePreset,
  chassis: THREE.MeshBasicMaterial
): void {
  const frontPath = preset.venusShadeTextures?.front ?? preset.panelTexture;
  const backPath = preset.venusShadeTextures?.back ?? preset.panelTexture;
  const frontMaterial = createTexturedMaterial(frontPath, `${preset.id}-front`, THREE.FrontSide);
  const backMaterial = createTexturedMaterial(backPath, `${preset.id}-back`, THREE.BackSide);
  const formation = new THREE.Group();
  formation.name = 'venus-shade-orbital-formation';
  formation.add(buildVenusShadePrimary(frontMaterial, backMaterial, 'venus-shade-primary'));
  for (const side of [2, -2]) {
    const support = new THREE.Group();
    support.name = `shade-support-reflector-${side < 0 ? 'left' : 'right'}`;
    support.position.set(
      side * VENUS_SHADE_SUPPORT_SIDE_OFFSET,
      VENUS_SHADE_COOLING_SUPPORT_INWARD_OFFSET,
      0
    );
    support.rotation.z = Math.sign(side) * VENUS_SHADE_COOLING_SUPPORT_ANGLE;
    const supportFront = mesh(
      new THREE.CircleGeometry(1.15, 32),
      frontMaterial,
      'shade-support-front'
    );
    supportFront.rotation.x = -Math.PI / 2;
    const supportBack = mesh(
      new THREE.CircleGeometry(1.15, 32),
      backMaterial,
      'shade-support-back'
    );
    supportBack.rotation.x = supportFront.rotation.x;
    const supportRim = mesh(
      new THREE.TorusGeometry(1.15, 0.04, 5, 32),
      chassis,
      'shade-support-rim'
    );
    supportRim.rotation.x = Math.PI / 2;
    support.add(supportFront, supportBack, supportRim);
    formation.add(support);
  }
  group.add(formation);
}

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, name: string): THREE.Mesh {
  const result = new THREE.Mesh(geometry, material);
  result.name = name;
  return result;
}
