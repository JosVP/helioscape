import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { ActiveOrreryShipmentDot } from '@app/core/models';
import { resolveShipmentLaunchPosition } from './orrery-shipment-launch-position';

const origin = new THREE.Vector3(11, 0, 0);
const earth = new THREE.Mesh(new THREE.SphereGeometry(0.7));

function cargo(destinationPlanetId: 'mars' | 'venus'): ActiveOrreryShipmentDot {
  return {
    id: `cargo:earth:${destinationPlanetId}`, routeId: `cargo:earth:${destinationPlanetId}`,
    kind: 'cargo', originPlanetId: 'earth', destinationPlanetId, propulsionMode: 'chemical',
    launchWindowPolicy: 'earth_inner_worlds', launchedYear: 2033, arrivalYear: 2040,
    progress: 0, motionEasing: 'linear', arrivalPolicy: 'predicted',
  };
}

describe('shipment launch position', () => {
  it('starts Mars cargo at Earth’s outward surface', () => {
    expect(resolveShipmentLaunchPosition(cargo('mars'), origin, earth, 7 / 12).x)
      .toBeCloseTo(11 + 0.7 - 7 / 12);
  });

  it('starts Venus cargo at Earth’s inward surface', () => {
    expect(resolveShipmentLaunchPosition(cargo('venus'), origin, earth, 7 / 12).x)
      .toBeCloseTo(11 - 0.7 + 7 / 12);
  });
});
