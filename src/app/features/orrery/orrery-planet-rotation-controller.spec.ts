import { describe, expect, it } from 'vitest';
import { OrreryPlanetRotationController } from './orrery-planet-rotation-controller';
import { STANDARD_MOTION_DURATION_MS } from '@app/shared/config/motion.config';

describe('OrreryPlanetRotationController', () => {
  it('keeps automatic rotation and cloud motion before dragging in colonization mode', () => {
    const controller = new OrreryPlanetRotationController();
    controller.syncMode('mars', 0);

    const initial = controller.resolvePresentation('mars', 1.2, 0.4, 0);
    const later = controller.resolvePresentation('mars', 2.4, 0.8, 100);

    expect(initial.rotationX).toBe(0);
    expect(later.rotationX).toBe(0);
    expect(later.rotationY).toBe(2.4);
    expect(later.cloudTextureOffset).toBe(0.8);
  });

  it('freezes automatic spin once dragging starts', () => {
    const controller = new OrreryPlanetRotationController();
    controller.syncMode('mars', 0);
    controller.resolvePresentation('mars', 1.2, 0.4, 0);
    controller.beginDrag(7, 100, 100);

    expect(controller.drag(7, 125, 80)).toBe(true);
    const dragged = controller.resolvePresentation('mars', 2.4, 0.8, 100);
    controller.endDrag(7);
    const afterRelease = controller.resolvePresentation('mars', 3.1, 0.95, 200);

    expect(dragged.rotationX).toBeLessThan(0);
    expect(dragged.rotationY).toBeGreaterThan(1.2);
    expect(dragged.cloudTextureOffset).toBe(0.8);
    expect(afterRelease.rotationX).toBe(dragged.rotationX);
    expect(afterRelease.rotationY).toBe(dragged.rotationY);
    expect(afterRelease.cloudTextureOffset).toBe(0.95);
  });

  it('retains a drag completed between animation frames', () => {
    const controller = new OrreryPlanetRotationController();
    controller.syncMode('mars', 0);
    controller.resolvePresentation('mars', 1.2, 0.4, 0);
    controller.beginDrag(7, 100, 100);
    controller.drag(7, 125, 80);
    controller.endDrag(7);

    const result = controller.resolvePresentation('mars', 2.4, 0.8, 100);
    expect(result.rotationY).toBeCloseTo(1.4);
    expect(result.rotationX).toBeCloseTo(-0.16);
  });

  it('uses the newly focused planet rotation when dragged before its next frame', () => {
    const controller = new OrreryPlanetRotationController();
    controller.syncMode('mars', 0);
    controller.resolvePresentation('mars', 1.2, 0, 0);
    controller.resolvePresentation('venus', 2.5, 0, 0);
    controller.syncMode('venus', 10);
    controller.beginDrag(7, 100, 100);
    controller.drag(7, 125, 100);
    controller.endDrag(7);

    expect(controller.resolvePresentation('venus', 3, 0, 20).rotationY).toBeCloseTo(2.7);
  });

  it('eases back to current automatic presentation after leaving colonization', () => {
    const controller = new OrreryPlanetRotationController();
    controller.syncMode('mars', 0);
    controller.resolvePresentation('mars', 1.2, 0.4, 0);
    controller.beginDrag(7, 100, 100);
    controller.drag(7, 125, 80);
    controller.resolvePresentation('mars', 2.4, 0.8, 90);

    controller.syncMode(null, 100);
    const start = controller.resolvePresentation('mars', 2.4, 0.8, 100);
    const middle = controller.resolvePresentation(
      'mars', 2.5, 0.9, 100 + STANDARD_MOTION_DURATION_MS / 2,
    );
    const restored = controller.resolvePresentation(
      'mars', 2.6, 1, 100 + STANDARD_MOTION_DURATION_MS,
    );

    expect(start.rotationX).toBeLessThan(0);
    expect(middle.rotationX).toBeGreaterThan(start.rotationX);
    expect(middle.rotationX).toBeLessThan(0);
    expect(restored).toEqual({
      rotationX: 0,
      rotationY: 2.6,
      cloudTextureOffset: 1,
    });
    expect(controller.isDragging).toBe(false);
  });
});
