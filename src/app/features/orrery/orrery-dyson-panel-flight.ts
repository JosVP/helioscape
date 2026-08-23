import * as THREE from 'three';
import { ORRERY_DYSON_PANEL_ARRIVAL_RADIUS } from './orrery-scene.config';

const TRANSFER_PROGRESS = 0.82;
const TRANSFER_SWEEP_RADIANS = Math.PI * 0.72;

export interface OrreryDysonPanelFlight {
  readonly originRadius: number;
  readonly launchAngle: number;
  readonly orbitEntryAngle: number;
}

export function buildDysonPanelFlight(origin: THREE.Vector3): OrreryDysonPanelFlight {
  const launchAngle = Math.atan2(origin.z, origin.x);
  return {
    originRadius: origin.length(),
    launchAngle,
    orbitEntryAngle: launchAngle - TRANSFER_SWEEP_RADIANS,
  };
}

export function sampleDysonPanelPosition(flight: OrreryDysonPanelFlight,
  progress: number): THREE.Vector3 {
  const normalized = clampProgress(progress);
  if (normalized < TRANSFER_PROGRESS) {
    const transferProgress = normalized / TRANSFER_PROGRESS;
    const radius = THREE.MathUtils.lerp(
      flight.originRadius,
      ORRERY_DYSON_PANEL_ARRIVAL_RADIUS,
      transferProgress,
    );
    const angle = THREE.MathUtils.lerp(flight.launchAngle, flight.orbitEntryAngle, transferProgress);
    return new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
  }
  return new THREE.Vector3(
    Math.cos(flight.orbitEntryAngle) * ORRERY_DYSON_PANEL_ARRIVAL_RADIUS,
    0,
    Math.sin(flight.orbitEntryAngle) * ORRERY_DYSON_PANEL_ARRIVAL_RADIUS,
  );
}

export function getDysonPanelOpacity(progress: number): number {
  const normalized = clampProgress(progress);
  const fadeIn = Math.min(1, normalized / 0.04);
  if (normalized <= TRANSFER_PROGRESS) return fadeIn;
  return fadeIn * (1 - (normalized - TRANSFER_PROGRESS) / (1 - TRANSFER_PROGRESS));
}

function clampProgress(progress: number): number {
  return Math.min(1, Math.max(0, progress));
}