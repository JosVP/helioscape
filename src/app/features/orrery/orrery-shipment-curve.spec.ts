import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildHohmannTransitCurve,
  sampleTransitPosition,
  sampleTransitTrail,
} from './orrery-transit-trajectory';

describe('orrery transit trajectory', () => {
  it('samples stable endpoints and a short final trail', () => {
    const start = new THREE.Vector3(8, 0, 0);
    const end = new THREE.Vector3(0, 0, 15);
    const curve = buildHohmannTransitCurve(start, end);
    const startPoint = sampleTransitPosition(curve, 0);
    const midPoint = sampleTransitPosition(curve, 0.5);
    const endPoint = sampleTransitPosition(curve, 1);
    const points = sampleTransitTrail(curve, 1, 0.12, 8);

    expect(startPoint.distanceTo(start)).toBeCloseTo(0, 6);
    expect(endPoint.distanceTo(end)).toBeCloseTo(0, 6);
    expect(midPoint.y).toBe(0);
    expect(points[0]?.distanceTo(end) ?? 0).toBeGreaterThan(0);
    expect(points[points.length - 1]?.distanceTo(end) ?? 1).toBeCloseTo(0, 6);
  });

  it('follows a flat half-ellipse around the Sun', () => {
    const curve = buildHohmannTransitCurve(
      new THREE.Vector3(11, 0, 0), new THREE.Vector3(-15.8, 0, 0),
    );
    const points = sampleTransitTrail(curve, 0.7, 0.12, 8);
    const start = sampleTransitPosition(curve, 0);
    const end = sampleTransitPosition(curve, 1);

    expect(start.length()).toBeCloseTo(11, 5);
    expect(end.length()).toBeCloseTo(15.8, 5);
    expect(points.every((point) => point.y === 0)).toBe(true);
    expect(points).toHaveLength(9);
  });
});