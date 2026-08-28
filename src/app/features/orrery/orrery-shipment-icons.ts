import type { ActiveOrreryShipmentDot } from '@app/core/models';
import * as THREE from 'three';
import { loadOrrerySvgTexture } from './orrery-textures';

export function updateShipmentIcon(sprite: THREE.Sprite,
  kind: ActiveOrreryShipmentDot['kind']): void {
  if (sprite.userData['shipmentIconKind'] === kind) return;
  sprite.material.map?.dispose();
  const label = `shipment-${kind}-icon`;
  sprite.material.map = typeof document === 'undefined'
    ? createServerShipmentIconTexture(label)
    : loadOrrerySvgTexture(getShipmentIconPath(kind), label);
  sprite.material.needsUpdate = true;
  sprite.userData['shipmentIconKind'] = kind;
}

function createServerShipmentIconTexture(label: string): THREE.Texture {
  const texture = new THREE.Texture();
  texture.name = `${label}-svg-texture`;
  return texture;
}

function getShipmentIconPath(kind: ActiveOrreryShipmentDot['kind']): string {
  if (kind === 'ship' || kind === 'cargo') return '/assets/ai/svg/orrery/shipment-rocket.svg';
  if (kind === 'materials') return '/assets/ai/svg/orrery/shipment-component.svg';
  if (kind === 'icy_asteroid') return '/assets/ai/svg/orrery/asteroids/asteroid-1.svg';
  if (kind === 'processed_ice' || kind === 'nitrogen') {
    return '/assets/ai/svg/orrery/shipment-component.svg';
  }
  return '/assets/ai/svg/icons/dyson-panel.svg';
}
