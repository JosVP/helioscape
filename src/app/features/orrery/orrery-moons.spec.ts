import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { applyOrreryMoonCarouselPresentation, updateOrreryMoons } from './orrery-moons';
import type { OrreryMoonObject } from './orrery-scene.types';
import { createMoonGeometry } from '@app/shared/rendering/moon-geometry';
import type { MoonData } from '@app/core/models';
import moonsJson from '../../../../public/data/moon.json';
import { getMoonVisualAngularSpeed } from './orrery-moon-motion';

const NATIVE_EUROPA_MISSION = {
  moonId: 'europa' as const,
  status: 'native' as const,
  destinationPlanetId: null,
  departureYear: null,
  arrivalYear: null,
};

describe('updateOrreryMoons', () => {
  it('keeps Ganymede and Callisto parented to Jupiter', () => {
    const jupiter = new THREE.Mesh();
    const ganymede = makeMoon('ganymede', 'jupiter', 2.2);
    const callisto = makeMoon('callisto', 'jupiter', 2.6);

    updateOrreryMoons(
      new Map([['ganymede', ganymede], ['callisto', callisto]]),
      new Map([['jupiter', jupiter]]), {}, false, null, 1, false, 1, 1,
      { moonId: 'europa', status: 'native', destinationPlanetId: null,
        departureYear: null, arrivalYear: null },
    );

    expect(ganymede.parentId).toBe('jupiter');
    expect(callisto.parentId).toBe('jupiter');
    expect(ganymede.mesh.userData['parentId']).toBe('jupiter');
    expect(callisto.mesh.userData['parentId']).toBe('jupiter');
  });

  it('keeps Europa visible on its dedicated impact transit', () => {
    const jupiter = new THREE.Mesh();
    const venus = new THREE.Mesh();
    const moon = makeMoon('europa', 'jupiter', 1.8);

    updateOrreryMoons(
      new Map([['europa', moon]]), new Map([['jupiter', jupiter], ['venus', venus]]), {}, false,
      null, 1, false, 1, 1, {
        moonId: 'europa', status: 'in_transit', destinationPlanetId: 'venus',
        departureYear: 2033, arrivalYear: 2043,
      }, 2038,
    );

    expect(moon.mesh.visible).toBe(true);
    expect(moon.mesh).toBeInstanceOf(THREE.Mesh);
    expect(moon.transitTrail.visible).toBe(true);
  });

  it('moves and destroys only the selected impact moon', () => {
    const europa = makeMoon('europa', 'jupiter', 1.8);
    const callisto = makeMoon('callisto', 'jupiter', 2.6);
    const moons = new Map([['europa', europa], ['callisto', callisto]]);
    const planets = new Map([['jupiter', new THREE.Mesh()], ['venus', new THREE.Mesh()]]);
    const mission = { moonId: 'callisto' as const, status: 'in_transit' as const,
      destinationPlanetId: 'venus' as const, departureYear: 2033, arrivalYear: 2043 };
    updateOrreryMoons(moons, planets, {}, false, null, 1, false, 1, 1, mission, 2038);
    expect(callisto.transitTrail.visible).toBe(true);
    expect(europa.transitTrail.visible).toBe(false);
    const destroyed = { ...mission, status: 'destroyed' as const };
    updateOrreryMoons(moons, planets, {}, true, null, 1, false, 1, 1, destroyed, 2043);
    expect(callisto.mesh.visible).toBe(false);
    expect(europa.mesh.visible).toBe(true);
    applyOrreryMoonCarouselPresentation(moons, {}, true, ['europa', 'callisto'], destroyed);
    expect(callisto.mesh.visible).toBe(false);
    expect(europa.mesh.visible).toBe(true);
  });

  it('fades the actual transit moon during the final half second', () => {
    const jupiter = new THREE.Mesh();
    const venus = new THREE.Mesh();
    const moon = makeMoon('europa', 'jupiter', 1.8);

    updateOrreryMoons(
      new Map([['europa', moon]]), new Map([['jupiter', jupiter], ['venus', venus]]), {}, false,
      null, 1, false, 1, 1, {
        moonId: 'europa', status: 'in_transit', destinationPlanetId: 'venus',
        departureYear: 2033, arrivalYear: 2043,
      }, 2042.875, 0.25,
    );

    expect(moon.mesh.material.opacity).toBeCloseTo(0.5);
    expect(moon.mesh.visible).toBe(true);
  });

  it('keeps a moon on its tilted orbit mesh', () => {
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(1.35, 0.008, 4, 72),
      new THREE.MeshBasicMaterial()
    );
    orbit.rotation.x = Math.PI / 2 - THREE.MathUtils.degToRad(5.145);
    const moon: OrreryMoonObject = {
      id: 'moon',
      nativeParentId: 'earth',
      parentId: 'earth',
      nativeOrreryPosition: new THREE.Vector3(),
      mesh: new THREE.Mesh(new THREE.SphereGeometry(0.1), new THREE.MeshBasicMaterial()),
      hitArea: new THREE.Mesh(new THREE.SphereGeometry(0.2), new THREE.MeshBasicMaterial()),
      orbit,
      transitTrail: new THREE.Line(new THREE.BufferGeometry(), new THREE.ShaderMaterial()),
      transitStartPosition: null,
      transitEndPosition: null,
      orbitSpeed: 0.008,
      rotationSpeed: 0.008,
      axialTiltDegrees: 6.68,
      angle: 0.4,
      rotationAngle: 0,
    };
    const earth = new THREE.Mesh();
    earth.position.set(8, 0, 3);

    updateOrreryMoons(
      new Map([['moon', moon]]),
      new Map([['earth', earth]]),
      {},
      false,
      'earth',
      0,
      false,
      1,
      1,
      NATIVE_EUROPA_MISSION,
    );

    const localPosition = moon.mesh.position
      .clone()
      .sub(orbit.position)
      .applyQuaternion(orbit.quaternion.clone().invert());
    expect(localPosition.z).toBeCloseTo(0);
    expect(Math.hypot(localPosition.x, localPosition.y)).toBeCloseTo(1.35);
    expect(moon.mesh.visible).toBe(true);
    expect(moon.orbit.visible).toBe(true);
  });

  it('keeps sibling moons visible and hides moon orbit paths during moon focus', () => {
    const earth = new THREE.Mesh();
    const selected = makeMoon('moon', 'earth', 1.35);
    const sibling = makeMoon('sibling', 'earth', 1.7);

    updateOrreryMoons(
      new Map([['moon', selected], ['sibling', sibling]]),
      new Map([['earth', earth]]), {}, false, 'moon', 0, false, 1, 1,
      NATIVE_EUROPA_MISSION,
    );

    expect(selected.mesh.visible).toBe(true);
    expect(sibling.mesh.visible).toBe(true);
    expect(selected.orbit.visible).toBe(false);
    expect(sibling.orbit.visible).toBe(false);
  });

  it('applies colonization fade opacity to moons and their orbit paths', () => {
    const earth = new THREE.Mesh();
    const moon = makeMoon('moon', 'earth', 1.35);

    updateOrreryMoons(
      new Map([['moon', moon]]),
      new Map([['earth', earth]]), {}, false, 'earth', 0, false, 1, 0.5,
      NATIVE_EUROPA_MISSION,
    );

    expect(moon.mesh.visible).toBe(true);
    expect(moon.mesh.material.opacity).toBe(0.5);
    expect(moon.orbit.visible).toBe(true);
    expect(moon.orbit.material.opacity).toBe(0.175);
  });

  it('keeps outgoing carousel moons visible without their orbit paths', () => {
    const earth = new THREE.Mesh();
    const mars = new THREE.Mesh();
    const moon = makeMoon('moon', 'earth', 1.35);
    const moons = new Map([['moon', moon]]);

    updateOrreryMoons(
      moons, new Map([['earth', earth], ['mars', mars]]), {}, false, 'mars', 0, false, 1, 1,
      NATIVE_EUROPA_MISSION,
    );
    expect(moon.mesh.visible).toBe(false);

    applyOrreryMoonCarouselPresentation(moons, {}, false, ['moon', 'earth', 'mars'], NATIVE_EUROPA_MISSION);

    expect(moon.mesh.visible).toBe(true);
    expect(moon.mesh.material.opacity).toBe(1);
    expect(moon.hitArea.visible).toBe(false);
    expect(moon.orbit.visible).toBe(false);
  });
});

function makeMoon(id: string, parentId: string, orbitRadius: number): OrreryMoonObject {
  return {
    id, nativeParentId: parentId, parentId, nativeOrreryPosition: new THREE.Vector3(),
    mesh: new THREE.Mesh(new THREE.SphereGeometry(0.1), new THREE.MeshBasicMaterial()),
    hitArea: new THREE.Mesh(new THREE.SphereGeometry(0.2), new THREE.MeshBasicMaterial()),
    orbit: new THREE.Mesh(
      new THREE.TorusGeometry(orbitRadius, 0.008, 4, 72), new THREE.MeshBasicMaterial(),
    ),
    transitTrail: new THREE.Line(new THREE.BufferGeometry(), new THREE.ShaderMaterial()),
    transitStartPosition: null,
    transitEndPosition: null,
    orbitSpeed: 0.008, rotationSpeed: 0.008, axialTiltDegrees: 0,
    angle: 0.4, rotationAngle: 0,
  };
}

describe('createMoonGeometry', () => {
  it('uses the measured Phobos axis ratios instead of a sphere', () => {
    const geometry = createMoonGeometry('phobos', {
      visualRadius: 1, orbitRadius: 1, orbitSpeed: 0, inclinationDegrees: 0,
      initialAngle: 0, color: '#ffffff', shape: 'irregular',
      axisScale: [1, 22 / 27, 18 / 27], nativeOrreryPosition: [0, 0, 0],
    });
    geometry.computeBoundingBox();
    const size = geometry.boundingBox?.getSize(new THREE.Vector3());
    expect((size?.y ?? 0) / (size?.x ?? 1)).toBeCloseTo(22 / 27, 1);
    expect((size?.z ?? 0) / (size?.x ?? 1)).toBeCloseTo(18 / 27, 1);
  });

  it('keeps duplicated face vertices coincident so irregular bodies have no cracks', () => {
    const geometry = createMoonGeometry('deimos', {
      visualRadius: 1, orbitRadius: 1, orbitSpeed: 0, inclinationDegrees: 0,
      initialAngle: 0, color: '#ffffff', shape: 'irregular',
      axisScale: [1, 0.8, 0.733], nativeOrreryPosition: [0, 0, 0],
    });
    const positions = geometry.getAttribute('position');
    const edgeCounts = new Map<string, number>();
    const key = (index: number): string => [positions.getX(index), positions.getY(index), positions.getZ(index)]
      .map((value) => value.toFixed(6)).join(',');
    for (let index = 0; index < positions.count; index += 3) {
      const vertices = [key(index), key(index + 1), key(index + 2)];
      for (const [start, end] of [[0, 1], [1, 2], [2, 0]]) {
        const edge = [vertices[start], vertices[end]].sort().join('|');
        edgeCounts.set(edge, (edgeCounts.get(edge) ?? 0) + 1);
      }
    }
    expect([...edgeCounts.values()].every((count) => count === 2)).toBe(true);
  });
});

describe('moon catalog', () => {
  const moons = moonsJson as unknown as MoonData[];

  it('includes each planet system\'s famous major moons', () => {
    const ids = new Set(moons.map((moon) => moon.id));
    for (const id of ['io', 'europa', 'rhea', 'iapetus', 'dione', 'tethys',
      'enceladus', 'mimas', 'miranda', 'ariel', 'umbriel', 'titania', 'oberon',
      'proteus', 'triton', 'nereid']) expect(ids.has(id as MoonData['id'])).toBe(true);
  });

  it('authors physical orbit and rotation data for every moon', () => {
    expect(moons.every((moon) => (moon.visual.orbitalPeriodEarthDays ?? 0) > 0)).toBe(true);
    expect(moons.every((moon) => (moon.visual.rotationPeriodEarthDays ?? 0) > 0)).toBe(true);
    expect(moons.every((moon) => moon.visual.rotationDirection !== undefined)).toBe(true);
    expect(moons.every((moon) => moon.visual.axialTiltDegrees !== undefined)).toBe(true);
  });

  it('renders Phobos clearly faster than Deimos from their measured periods', () => {
    const phobos = moons.find((moon) => moon.id === 'phobos');
    const deimos = moons.find((moon) => moon.id === 'deimos');
    expect(phobos?.visual.orbitalPeriodEarthDays).toBeCloseTo(0.31891);
    expect(deimos?.visual.orbitalPeriodEarthDays).toBeCloseTo(1.26244);
    const phobosSpeed = getMoonVisualAngularSpeed(phobos?.visual.orbitalPeriodEarthDays ?? 1, 'prograde');
    const deimosSpeed = getMoonVisualAngularSpeed(deimos?.visual.orbitalPeriodEarthDays ?? 1, 'prograde');
    expect(phobosSpeed / deimosSpeed).toBeGreaterThan(2.5);
  });

  it('makes Triton retrograde and the major Uranian system sideways', () => {
    const triton = moons.find((moon) => moon.id === 'triton');
    const uranianMoons = moons.filter((moon) => moon.nativeParentId === 'uranus');
    expect(triton?.visual.rotationDirection).toBe('retrograde');
    expect(getMoonVisualAngularSpeed(
      triton?.visual.orbitalPeriodEarthDays ?? 1,
      triton?.visual.rotationDirection ?? 'prograde',
    )).toBeLessThan(0);
    expect(uranianMoons.every((moon) => moon.visual.inclinationDegrees > 90)).toBe(true);
  });

  it('balances visible size by compressed diameter rather than a tiny moon appearing largest', () => {
    const radius = (id: MoonData['id']): number =>
      moons.find((moon) => moon.id === id)?.visual.visualRadius ?? 0;
    expect(radius('phobos')).toBeLessThan(radius('io') / 2);
    expect(radius('deimos')).toBeLessThan(radius('moon') / 2);
    expect(radius('ganymede')).toBeGreaterThanOrEqual(radius('io'));
  });

  it('keeps outer-system moons outside their parent body or rings', () => {
    const outerMoons = moons.filter((moon) => ['jupiter', 'saturn'].includes(moon.nativeParentId));
    expect(outerMoons.every((moon) => moon.visual.visualRadius <= 0.12)).toBe(true);
    expect(outerMoons.filter((moon) => moon.nativeParentId === 'jupiter')
      .every((moon) => moon.visual.orbitRadius > 1.5)).toBe(true);
    expect(outerMoons.filter((moon) => moon.nativeParentId === 'saturn')
      .every((moon) => moon.visual.orbitRadius > 2.56)).toBe(true);
  });
});
