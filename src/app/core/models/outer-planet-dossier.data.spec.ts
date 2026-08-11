import { describe, expect, it } from 'vitest';
import type { PlanetData } from './planet.model';
import jupiterJson from '../../../../public/data/planets/jupiter.json';
import saturnJson from '../../../../public/data/planets/saturn.json';
import uranusJson from '../../../../public/data/planets/uranus.json';
import neptuneJson from '../../../../public/data/planets/neptune.json';
import plutoJson from '../../../../public/data/planets/pluto.json';
import planetsJson from '../../../../public/data/planets.json';

describe('non-terraforming planet dossiers', () => {
  const mercury = (planetsJson as unknown as PlanetData[])
    .find((planet) => planet.id === 'mercury');
  const planets = [mercury, jupiterJson, saturnJson, uranusJson, neptuneJson, plutoJson]
    .filter((planet): planet is PlanetData => planet !== undefined);

  it('provides overview copy, subtitles, designations, and nonzero gravity', () => {
    expect(planets).toHaveLength(6);
    for (const planet of planets) {
      expect(planet.dossier?.subtitle.length).toBeGreaterThan(0);
      expect(planet.dossier?.summary.length).toBeGreaterThan(0);
      expect(planet.dossier?.systemDesignation.length).toBeGreaterThan(0);
      expect(planet.dossier?.gravityEarthG).toBeGreaterThan(0);
    }
  });

  it('uses accepted Earth-relative gravity ratios', () => {
    const gravity = Object.fromEntries(planets.map((planet) => [
      planet.id, planet.dossier?.gravityEarthG,
    ]));
    expect(gravity).toEqual({
      mercury: 0.38, jupiter: 2.53, saturn: 1.07,
      uranus: 0.89, neptune: 1.14, pluto: 0.06,
    });
  });
});
