import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import { loadOrrerySvgTexture } from './orrery-textures';

const LINK_POINT_COUNT = 17;

export function buildOrbitalDeploymentNetwork(preset: OrreryInfrastructurePreset): THREE.Group {
  const root = new THREE.Group();
  root.name = `infrastructure-${preset.id}`;
  root.userData['anchorId'] = preset.anchorId;
  root.userData['visualModel'] = preset.visualModel;
  const config = preset.orbitalDeploymentNetwork;
  if (!config) return root;
  const structure = material(config.textures.structure, 'odn-structure');
  const hub = material(config.textures.hub, 'odn-hub');
  const satellite = material(config.textures.satellite, 'odn-satellite');
  const payload = material(config.textures.payload, 'odn-payload');
  const aperture = material(config.textures.aperture, 'odn-aperture');
  root.add(buildHub(hub, structure, payload, aperture));
  config.satellitePlaneInclinationsDegrees.forEach((_, index) => {
    root.add(buildSatellite(index, satellite, structure, payload, aperture));
    root.add(buildLink(index));
  });
  return root;
}

function buildHub(
  hubMaterial: THREE.Material,
  structure: THREE.Material,
  payload: THREE.Material,
  aperture: THREE.Material
): THREE.Group {
  const hub = new THREE.Group();
  hub.name = 'odn-command-hub';
  const body = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.9, 12), hubMaterial, 'odn-hub-body');
  body.rotation.z = Math.PI / 2;
  const storage = mesh(new THREE.BoxGeometry(0.7, 0.58, 0.58), payload, 'odn-storage-module');
  storage.position.x = -0.62;
  const dock = mesh(new THREE.TorusGeometry(0.27, 0.06, 6, 16), structure, 'odn-hub-dock');
  dock.position.x = 0.5;
  dock.rotation.y = Math.PI / 2;
  const deployment = mesh(
    new THREE.CylinderGeometry(0.14, 0.24, 0.32, 10), aperture, 'odn-hub-aperture'
  );
  deployment.position.x = 0.63;
  deployment.rotation.z = -Math.PI / 2;
  hub.add(body, storage, dock, deployment);
  return hub;
}

function buildSatellite(
  index: number,
  satelliteMaterial: THREE.Material,
  structure: THREE.Material,
  payload: THREE.Material,
  aperture: THREE.Material
): THREE.Group {
  const satellite = new THREE.Group();
  satellite.name = `odn-dispenser-satellite-${index}`;
  const body = mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.52, 10), satelliteMaterial, 'odn-satellite-body'
  );
  body.rotation.z = Math.PI / 2;
  const rack = mesh(new THREE.BoxGeometry(0.45, 0.22, 0.48), payload, 'odn-payload-rack');
  rack.position.x = -0.35;
  const panel = mesh(new THREE.BoxGeometry(0.08, 0.85, 0.36), structure, 'odn-relay-panel');
  panel.position.x = -0.08;
  const deployment = mesh(
    new THREE.ConeGeometry(0.18, 0.34, 10), aperture, 'odn-deployment-aperture'
  );
  deployment.position.x = 0.42;
  deployment.rotation.z = -Math.PI / 2;
  satellite.add(body, rack, panel, deployment);
  return satellite;
}

function buildLink(index: number): THREE.Line {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(new Float32Array(LINK_POINT_COUNT * 3), 3)
  );
  const link = new THREE.Line(
    geometry,
    new THREE.LineDashedMaterial({
      color: '#80d8df',
      transparent: true,
      opacity: 0.32,
      dashSize: 0.35,
      gapSize: 0.22,
    })
  );
  link.name = `odn-network-link-${index}`;
  return link;
}

function material(path: string, label: string): THREE.MeshBasicMaterial {
  const map = typeof document === 'undefined' ? new THREE.Texture() : loadOrrerySvgTexture(path, label);
  const result = new THREE.MeshBasicMaterial({ color: '#ffffff', map });
  result.userData['texturePath'] = path;
  return result;
}

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, name: string): THREE.Mesh {
  const result = new THREE.Mesh(geometry, material);
  result.name = name;
  return result;
}
