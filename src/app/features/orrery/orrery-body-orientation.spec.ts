import type { PlanetData } from '@app/core/models';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import innerPlanetsJson from '../../../../public/data/planets.json';
import jupiterJson from '../../../../public/data/planets/jupiter.json';
import neptuneJson from '../../../../public/data/planets/neptune.json';
import saturnJson from '../../../../public/data/planets/saturn.json';
import uranusJson from '../../../../public/data/planets/uranus.json';
import { applyPlanetAxialRotation, getSignedPlanetSpinSpeed } from './orrery-body-orientation';

describe('orrery body orientation', () => {
  const planets = [
    ...(innerPlanetsJson as unknown as PlanetData[]),
    jupiterJson,
    saturnJson,
    uranusJson,
    neptuneJson,
  ] as unknown as PlanetData[];

  it('authors a measured axial tilt for every visible planet', () => {
    expect(planets).toHaveLength(8);
    expect(planets.every((planet) => planet.visual.axialTiltDegrees !== undefined)).toBe(true);
  });

  it('tilts Uranus onto its side while keeping Neptune moderately tilted', () => {
    const uranus = planets.find((planet) => planet.id === 'uranus');
    const neptune = planets.find((planet) => planet.id === 'neptune');
    const mesh = new THREE.Mesh();
    applyPlanetAxialRotation(mesh, uranus?.visual.axialTiltDegrees ?? 0, 0);
    expect(THREE.MathUtils.radToDeg(mesh.rotation.x)).toBeCloseTo(97.77);
    expect(neptune?.visual.axialTiltDegrees).toBeCloseTo(28.32);
  });

  it('spins Venus and Uranus retrograde', () => {
    for (const id of ['venus', 'uranus']) {
      const planet = planets.find((candidate) => candidate.id === id);
      expect(planet?.initialState.axisRotationDirection).toBe('retrograde');
      expect(getSignedPlanetSpinSpeed(
        planet?.initialState.axisSpinSpeed ?? 0,
        planet?.initialState.axisRotationDirection ?? 'prograde',
      )).toBeLessThan(0);
    }
  });
});
