import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  buildDysonPanelFlight,
  getDysonPanelOpacity,
  sampleDysonPanelPosition,
} from './orrery-dyson-panel-flight';
import { ORRERY_DYSON_PANEL_ARRIVAL_RADIUS, ORRERY_SUN_RADIUS } from './orrery-scene.config';

describe('Dyson panel flight', () => {
  const flight = buildDysonPanelFlight(new THREE.Vector3(5, 0, 0));

  it('transfers inward, then remains at the Sun while fading out', () => {
    const launchPosition = sampleDysonPanelPosition(flight, 0);
    const transferPosition = sampleDysonPanelPosition(flight, 0.5);
    const sunPosition = sampleDysonPanelPosition(flight, 0.82);
    const fadePosition = sampleDysonPanelPosition(flight, 0.95);

    expect(launchPosition.length()).toBeCloseTo(5);
    expect(transferPosition.length()).toBeLessThan(launchPosition.length());
    expect(sunPosition.length()).toBeCloseTo(ORRERY_DYSON_PANEL_ARRIVAL_RADIUS);
    expect(sunPosition.length()).toBeGreaterThan(ORRERY_SUN_RADIUS);
    expect(fadePosition.distanceTo(sunPosition)).toBeCloseTo(0);
  });

  it('fades a panel immediately after it reaches the Sun', () => {
    expect(getDysonPanelOpacity(0.82)).toBeCloseTo(1);
    expect(getDysonPanelOpacity(0.95)).toBeLessThan(0.4);
    expect(getDysonPanelOpacity(1)).toBe(0);
  });
});