import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildOrbitalShipmentCurve,
  buildShipmentCurve,
  sampleShipmentCurve,
  sampleShipmentTrailPoints,
} from './orrery-shipment-curve';

describe('orrery shipment curve', () => {
  it('samples stable endpoints and monotonic x progress for a simple route', () => {
    const start = new THREE.Vector3(0, 0, 0);
    const end = new THREE.Vector3(10, 0, 0);
    const curve = buildShipmentCurve(start, end, 0.25);
    const startPoint = sampleShipmentCurve(curve, 0);
    const midPoint = sampleShipmentCurve(curve, 0.5);
    const endPoint = sampleShipmentCurve(curve, 1);
    const points = sampleShipmentTrailPoints(curve, 1, 0.12, 8);

    expect(startPoint.distanceTo(start)).toBeCloseTo(0, 6);
    expect(endPoint.distanceTo(end)).toBeCloseTo(0, 6);
    expect(midPoint.y).toBe(0);
    expect(points[0]?.x ?? 0).toBeLessThan(points[points.length - 1]?.x ?? 0);
    expect(points[0]?.x ?? 0).toBeGreaterThan(0);
  });

  it('follows a flat half-ellipse around the Sun', () => {
    const curve = buildOrbitalShipmentCurve(11, 15.8, 0, Math.PI);
    const points = sampleShipmentTrailPoints(curve, 0.7, 0.12, 8);
    const start = sampleShipmentCurve(curve, 0);
    const end = sampleShipmentCurve(curve, 1);

    expect(start.length()).toBeCloseTo(11, 5);
    expect(end.length()).toBeCloseTo(15.8, 5);
    expect(points.every((point) => point.y === 0)).toBe(true);
    expect(points).toHaveLength(9);
  });
});