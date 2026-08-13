import { describe, expect, it } from 'vitest';
import { OrreryPlanetRotationController } from './orrery-planet-rotation-controller';
import { STANDARD_MOTION_DURATION_MS } from '@app/shared/config/motion.config';

describe('OrreryPlanetRotationController', () => {
  it('freezes automatic rotation and cloud motion in colonization mode', () => {
    const controller = new OrreryPlanetRotationController();
    controller.syncMode('mars', 0);

    const initial = controller.resolvePresentation('mars', 1.2, 0.4, 0);
    const later = controller.resolvePresentation('mars', 2.4, 0.8, 100);

    expect(later).toEqual(initial);
  });

  it('rotates the active globe on both axes while dragging', () => {
    const controller = new OrreryPlanetRotationController();
    controller.syncMode('mars', 0);
    controller.resolvePresentation('mars', 1.2, 0.4, 0);
    controller.beginDrag(7, 100, 100);

    expect(controller.drag(7, 125, 80)).toBe(true);
    const dragged = controller.resolvePresentation('mars', 2.4, 0.8, 100);

    expect(dragged.rotationX).toBeLessThan(0);
    expect(dragged.rotationY).toBeGreaterThan(1.2);
    expect(dragged.cloudTextureOffset).toBe(0.4);
  });

  it('eases back to current automatic presentation after leaving colonization', () => {
    const controller = new OrreryPlanetRotationController();
    controller.syncMode('mars', 0);
    controller.resolvePresentation('mars', 1.2, 0.4, 0);
    controller.beginDrag(7, 100, 100);
    controller.drag(7, 125, 80);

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
