import { describe, expect, it } from 'vitest';
import { STANDARD_MOTION_DURATION_MS } from '@app/shared/config/motion.config';
import { OrreryPlanetRotationController } from './orrery-planet-rotation-controller';

describe('suggestion rotation', () => {
  it('eases along the short longitude path and freezes at the target', () => {
    const rotation = new OrreryPlanetRotationController();
    rotation.syncMode('mars', 0);
    rotation.aimAt('mars', 0.2, 3, -0.3, -3, 100, false);
    expect(rotation.resolvePresentation('mars', 1, 0, 100).rotationY).toBeCloseTo(3);
    const middle = rotation.resolvePresentation('mars', 2, 0, 100 + STANDARD_MOTION_DURATION_MS / 2);
    expect(middle.rotationY).toBeGreaterThan(3);
    expect(middle.rotationX).toBeLessThan(0.2);
    const end = rotation.resolvePresentation('mars', 4, 0.4, 100 + STANDARD_MOTION_DURATION_MS);
    expect(Math.sin(end.rotationY)).toBeCloseTo(Math.sin(-3));
    expect(end.rotationX).toBeCloseTo(-0.3);
    expect(rotation.resolvePresentation('mars', 8, 0.7, 2000)).toEqual({ ...end, cloudTextureOffset: 0.7 });
  });

  it('snaps with reduced motion and skips the return animation', () => {
    const rotation = new OrreryPlanetRotationController();
    rotation.syncMode('mars', 0);
    rotation.aimAt('mars', 0, 0, 0.4, -2, 10, true);
    expect(rotation.resolvePresentation('mars', 1, 0, 10).rotationY).toBe(-2);
    rotation.syncMode(null, 20);
    expect(rotation.resolvePresentation('mars', 1, 0, 20).rotationY).toBe(1);
  });

  it('finishes an active transition when reduced motion is enabled', () => {
    const rotation = new OrreryPlanetRotationController();
    let reduced = false;
    rotation.setReducedMotionReader(() => reduced);
    rotation.syncMode('mars', 0);
    rotation.aimAt('mars', 0, 0, 0.4, -2, 0, false);
    rotation.resolvePresentation('mars', 1, 0, 100);
    reduced = true;
    expect(rotation.resolvePresentation('mars', 1, 0, 101).rotationY).toBeCloseTo(-2);
    rotation.syncMode(null, 102);
    expect(rotation.resolvePresentation('mars', 1, 0, 102).rotationY).toBe(1);
  });

  it('lets drag interrupt an animation and ignores intents while dragging or for another planet', () => {
    const rotation = new OrreryPlanetRotationController();
    rotation.syncMode('mars', 0);
    rotation.aimAt('mars', 0, 0, 1, 2, 0, false);
    const middle = rotation.resolvePresentation('mars', 0, 0, 350);
    rotation.beginDrag(1, 0, 0);
    rotation.aimAt('mars', 0, 0, -1, -2, 350, true);
    rotation.aimAt('venus', 0, 0, -1, -2, 350, true);
    rotation.drag(1, 10, 0);
    rotation.endDrag(1);
    const result = rotation.resolvePresentation('mars', 0, 0, 1000);
    expect(result.rotationX).toBe(middle.rotationX);
    expect(result.rotationY).toBeCloseTo(middle.rotationY + 0.08);
    rotation.syncMode('venus', 1001);
    expect(rotation.resolvePresentation('venus', 1.2, 0, 1001).rotationY).toBe(1.2);
  });
});
