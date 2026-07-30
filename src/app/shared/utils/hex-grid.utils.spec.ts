import { describe, expect, it } from 'vitest';
import { axialToPixel, hexAnchor, pixelToAxial } from './hex-grid.utils';

describe('hex-grid utilities', () => {
  it('converts axial origin to pixel origin', () => {
    expect(axialToPixel(0, 0, 38, 12)).toEqual({ x: 0, y: 0 });
  });

  it('converts axial coordinates using pointy-top spacing plus authored gap', () => {
    const point = axialToPixel(2, -2, 38, 12);

    expect(point.x).toBeCloseTo(50 * Math.sqrt(3));
    expect(point.y).toBe(-150);
  });

  it('round-trips pixel positions back to axial layout coordinates', () => {
    const point = axialToPixel(2.4, -1.8, 42, 14);
    const axial = pixelToAxial(point.x, point.y, 42, 14);

    expect(axial.q).toBeCloseTo(2.4);
    expect(axial.r).toBeCloseTo(-1.8);
  });

  it('returns side anchors around a hex center', () => {
    const center = { x: 10, y: 20 };

    expect(hexAnchor(center, 'top', 8)).toEqual({ x: 10, y: 12 });
    expect(hexAnchor(center, 'bottom', 8)).toEqual({ x: 10, y: 28 });
    expect(hexAnchor(center, 'upper-right', 8).x).toBeCloseTo(10 + 4 * Math.sqrt(3));
    expect(hexAnchor(center, 'lower-left', 8).x).toBeCloseTo(10 - 4 * Math.sqrt(3));
  });
});
