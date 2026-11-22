import { describe, expect, it } from 'vitest';

// CPU reference of the surface shader's independent sunlitEdge expression.
function edgeGlow(viewFacing: number, sunAmount: number, width: number): number {
  const inset = 1 - Math.sqrt(Math.max(0, 1 - viewFacing * viewFacing));
  const distance = inset / Math.max(width, 0.001);
  const t = Math.max(0, Math.min(1, sunAmount / 0.35));
  return Math.exp(-distance * distance) * t * t * (3 - 2 * t);
}

describe('sunlit surface-edge glow profile', () => {
  it('never lights the dark hemisphere regardless of glow width', () => {
    for (const width of [0.06, 0.12, 0.2, 1]) {
      for (const viewFacing of [0, 0.2, 0.5, 1]) {
        for (const sunAmount of [-1, -0.5, -0.01, 0]) {
          expect(edgeGlow(viewFacing, sunAmount, width)).toBe(0);
        }
      }
    }
  });

  it('fades inward from the sunlit edge without washing over the centre', () => {
    // Pin reference geometry, not the independently user-tunable presentation default.
    const width = 0.12;
    expect(edgeGlow(0.2, 1, width)).toBeGreaterThan(0.9);
    expect(edgeGlow(0.4, 1, width)).toBeGreaterThan(0.5);
    expect(edgeGlow(0.8, 1, width)).toBeLessThan(0.001);
    expect(edgeGlow(1, 1, width)).toBeLessThan(0.000001);
    expect(edgeGlow(0.4, 1, 0.2)).toBeGreaterThan(edgeGlow(0.4, 1, 0.06));
  });

  it('fades on smoothly as the surface enters sunlight', () => {
    expect(edgeGlow(0.2, -0.001, 0.12)).toBe(0);
    expect(edgeGlow(0.2, 0.001, 0.12)).toBeLessThan(0.0001);
    expect(edgeGlow(0.2, 0.1, 0.12)).toBeLessThan(edgeGlow(0.2, 0.2, 0.12));
  });
});