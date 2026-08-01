import { resolvePlanetSurfaceTint } from './orrery-surface-tint';

describe('resolvePlanetSurfaceTint', () => {
  it('uses authored Venus and Mars tints at or above freezing', () => {
    expect(resolvePlanetSurfaceTint('venus', 20)).toBe('#e0b84f');
    expect(resolvePlanetSurfaceTint('mars', 0)).toBe('#c85e43');
  });

  it('blends toward ice blue between zero and minus forty Celsius', () => {
    expect(resolvePlanetSurfaceTint('mars', -20)).toBe('#b39da1');
    expect(resolvePlanetSurfaceTint('mars', -40)).toBe('#9edcff');
  });

  it('clamps temperatures below minus forty to full ice tint', () => {
    expect(resolvePlanetSurfaceTint('earth', -80)).toBe('#9edcff');
  });
});
