import type { OrreryInfrastructurePreset, OrreryLaserConstellationConfig } from '@app/core/models';
import * as THREE from 'three';
import { loadOrrerySvgTexture } from './orrery-textures';

export interface OrreryLaserConstellationResources {
  readonly group: THREE.Group;
  readonly units: readonly THREE.Group[];
  readonly beams: readonly THREE.Group[];
}

export function buildMarsLaserConstellation(
  preset: OrreryInfrastructurePreset,
  config: OrreryLaserConstellationConfig
): OrreryLaserConstellationResources {
  const group = new THREE.Group();
  group.name = `infrastructure-${preset.id}`;
  group.userData['anchorId'] = preset.anchorId;
  const units = Array.from({ length: config.count }, (_, index) =>
    buildLaserUnit(preset, config, index)
  );
  const beams = units.map((_, index) => buildLaserBeam(index));
  group.add(...units);
  return { group, units, beams };
}

function buildLaserUnit(
  preset: OrreryInfrastructurePreset,
  config: OrreryLaserConstellationConfig,
  index: number
): THREE.Group {
  const unit = new THREE.Group();
  unit.name = `mars-orbital-laser-${index}`;
  unit.userData['constellationIndex'] = index;
  const front = createTexturedMaterial(config.textures.panelFront, `${preset.id}-panel-front`);
  const back = createTexturedMaterial(config.textures.panelBack, `${preset.id}-panel-back`);
  const chassis = createTexturedMaterial(config.textures.chassis, `${preset.id}-chassis`);
  const generatorMaterial = createTexturedMaterial(
    config.textures.generator,
    `${preset.id}-generator`
  );

  const panel = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.1, 6), [
    chassis,
    front,
    back,
  ]);
  panel.name = 'laser-panel';
  const generator = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.25, 0.32, 10),
    generatorMaterial
  );
  generator.name = 'laser-generator';
  generator.position.y = 0.21;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 10), chassis);
  collar.position.y = -0.11;
  const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.34, 10), chassis);
  emitter.name = 'laser-emitter';
  emitter.position.y = -0.32;
  unit.add(panel, generator, collar, emitter);
  return unit;
}

function createTexturedMaterial(path: string, label: string): THREE.MeshBasicMaterial {
  const texture =
    typeof document === 'undefined' ? new THREE.Texture() : loadOrrerySvgTexture(path, label);
  return new THREE.MeshBasicMaterial({ map: texture, color: '#ffffff' });
}

function buildLaserBeam(index: number): THREE.Group {
  const beam = new THREE.Group();
  beam.name = `mars-laser-beam-${index}`;
  const glow = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 1, 8),
    new THREE.MeshBasicMaterial({
      color: '#ff2f1f',
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  glow.name = 'laser-beam-glow';
  glow.renderOrder = 100;
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 1, 8),
    new THREE.MeshBasicMaterial({ color: '#fff8f2' })
  );
  core.name = 'laser-beam-core';
  core.renderOrder = 101;
  beam.add(glow, core);
  beam.visible = false;
  beam.renderOrder = 100;
  return beam;
}
