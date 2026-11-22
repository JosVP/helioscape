import type { OrreryInfrastructureArchetype, OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import {
  buildMarsLaserConstellation,
  type OrreryLaserConstellationResources,
} from './orrery-laser-constellation-builder';
import { loadOrrerySvgTexture } from './orrery-textures';
import { buildSpecialInfrastructure } from './orrery-special-infrastructure-builder';

export interface OrreryInfrastructureRenderState {
  readonly group: THREE.Group;
  readonly objects: ReadonlyMap<string, THREE.Group>;
  readonly laserConstellation: OrreryLaserConstellationResources | null;
  readonly debrisHalo: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
}

export function buildOrreryInfrastructure(
  presets: readonly OrreryInfrastructurePreset[]
): OrreryInfrastructureRenderState {
  const group = new THREE.Group();
  group.name = 'orrery-logistics-art';
  const objects = new Map<string, THREE.Group>();
  let venusShadeSystem: THREE.Group | null = null;
  let laserConstellation: OrreryLaserConstellationResources | null = null;
  presets.forEach((preset) => {
    if (isVenusShadePreset(preset.id) && venusShadeSystem) {
      objects.set(preset.id, venusShadeSystem);
      return;
    }
    const laser = preset.laserConstellation
      ? buildMarsLaserConstellation(preset, preset.laserConstellation)
      : null;
    const object = laser?.group ?? buildSpecialInfrastructure(preset) ?? buildPresetObject(preset);
    object.visible = false;
    group.add(object);
    if (isVenusShadePreset(preset.id)) venusShadeSystem = object;
    if (laser) {
      laserConstellation = laser;
      group.add(...laser.beams);
    }
    objects.set(preset.id, object);
  });
  const debrisHalo = buildDebrisHalo();
  group.add(debrisHalo);
  return { group, objects, laserConstellation, debrisHalo };
}

function isVenusShadePreset(presetId: string): boolean {
  return presetId === 'venus-dedicated-shade' ||
    presetId === 'venus-dyson-shade' ||
    presetId === 'venus-day-night-mirrors';
}

function buildPresetObject(preset: OrreryInfrastructurePreset): THREE.Group {
  const group = new THREE.Group();
  group.name = `infrastructure-${preset.id}`;
  group.userData['anchorId'] = preset.anchorId;
  const texture =
    typeof document === 'undefined'
      ? new THREE.Texture()
      : loadOrrerySvgTexture(preset.panelTexture, preset.id);
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 0.75),
    new THREE.MeshBasicMaterial({ map: texture, color: '#ffffff', side: THREE.DoubleSide })
  );
  panel.position.z = 0.22;
  group.add(panel);
  addArchetypeGeometry(group, preset.archetype, preset.color);
  return group;
}

function addArchetypeGeometry(
  group: THREE.Group,
  archetype: OrreryInfrastructureArchetype,
  color: string
): void {
  if (archetype === 'ring') {
    addMesh(group, new THREE.TorusGeometry(1, 0.035, 5, 48), color);
    return;
  }
  if (archetype === 'ship') {
    const ship = addMesh(group, new THREE.ConeGeometry(0.24, 1.2, 5), color);
    ship.rotation.z = -Math.PI / 2;
    return;
  }
  if (archetype === 'tank-depot') {
    [-0.42, 0, 0.42].forEach((x) => {
      const tank = addMesh(group, new THREE.CylinderGeometry(0.18, 0.18, 0.7, 8), color);
      tank.position.set(x, 0, 0);
    });
    return;
  }
  if (archetype === 'relay') {
    addMesh(group, new THREE.OctahedronGeometry(0.32, 0), color);
    const mast = addMesh(group, new THREE.CylinderGeometry(0.045, 0.045, 1.1, 6), color);
    mast.rotation.z = Math.PI / 2;
    return;
  }
  if (archetype === 'array') {
    addMesh(group, new THREE.BoxGeometry(0.28, 0.28, 0.35), color);
    return;
  }
  addMesh(group, new THREE.CylinderGeometry(0.3, 0.38, 0.65, 8), color);
}

function addMesh(group: THREE.Group, geometry: THREE.BufferGeometry, color: string): THREE.Mesh {
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 })
  );
  group.add(mesh);
  return mesh;
}

function buildDebrisHalo(): THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial> {
  const positions: number[] = [];
  for (let index = 0; index < 96; index += 1) {
    const angle = index * Math.PI * (3 - Math.sqrt(5));
    const radius = 0.92 + ((index * 37) % 17) / 100;
    positions.push(
      Math.cos(angle) * radius,
      (((index * 29) % 13) - 6) / 70,
      Math.sin(angle) * radius
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: '#b9dce7',
    size: 0.045,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const halo = new THREE.Points(geometry, material);
  halo.name = 'europa-debris-halo';
  halo.visible = false;
  return halo;
}
