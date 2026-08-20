import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildHohmannTransitCurve, sampleTransitPosition } from './orrery-transit-trajectory';

describe('orrery transit trajectory', () => {
  it('takes the shorter reverse direction when that reaches the target sooner', () => {
    const curve = buildHohmannTransitCurve(
      new THREE.Vector3(5, 0, 0),
      new THREE.Vector3(0, 0, 8),
    );
    const midpoint = sampleTransitPosition(curve, 0.5);

    expect(curve.clockwiseSweep).toBeLessThan(0);
    expect(midpoint.z).toBeGreaterThan(0);
  });
});