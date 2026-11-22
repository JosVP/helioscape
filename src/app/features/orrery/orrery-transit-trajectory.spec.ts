import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  buildHohmannTransitCurve,
  buildProgradeInwardTransitCurve,
  resolveProgradeImpactPosition,
  sampleTransitPosition,
} from './orrery-transit-trajectory';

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

  it('keeps an inward moon transfer moving in the planets prograde direction', () => {
    const curve = buildProgradeInwardTransitCurve(
      new THREE.Vector3(22.5, 0, 0),
      new THREE.Vector3(0, 0, 8),
    );
    const earlyPosition = sampleTransitPosition(curve, 0.1);

    expect(curve.clockwiseSweep).toBeCloseTo(Math.PI * 1.5);
    expect(earlyPosition.z).toBeLessThan(0);
    expect(earlyPosition.length()).toBeLessThan(22.5);
  });

  it('offsets impact toward the limb that imparts prograde angular momentum', () => {
    const venusCenter = new THREE.Vector3(8, 0, 0);
    const impactPosition = resolveProgradeImpactPosition(venusCenter, 0.7);
    const impactOffset = impactPosition.clone().sub(venusCenter);
    const progradeRelativeVelocity = new THREE.Vector3(0, 0, -1);
    const angularMomentum = impactOffset.clone().cross(progradeRelativeVelocity);

    expect(impactPosition.x).toBeCloseTo(8.7);
    expect(impactOffset.length()).toBeCloseTo(0.7);
    expect(angularMomentum.y).toBeGreaterThan(0);
  });
});
