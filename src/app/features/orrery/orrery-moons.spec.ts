import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { applyOrreryMoonCarouselPresentation, updateOrreryMoons } from './orrery-moons';
import type { OrreryMoonObject } from './orrery-scene.types';
import { createMoonGeometry } from '@app/shared/rendering/moon-geometry';
import type { MoonData } from '@app/core/models';
import moonsJson from '../../../../public/data/moon.json';

describe('updateOrreryMoons', () => {
  it('keeps the actual relocating moon visible without a transit sprite', () => {
    const jupiter = new THREE.Mesh();
    const venus = new THREE.Mesh();
    const moon = makeMoon('europa', 'jupiter', 1.8);

    updateOrreryMoons(
      new Map([['europa', moon]]), new Map([['jupiter', jupiter], ['venus', venus]]), {}, false,
      null, 1, false, 1, 1, {
        europa: {
          moonId: 'europa', status: 'in_transit', destinationPlanetId: 'venus', outcome: 'impact',
          departureYear: 2033, arrivalYear: 2043,
        },
      }, 2038,
    );

    expect(moon.mesh.visible).toBe(true);
    expect(moon.mesh).toBeInstanceOf(THREE.Mesh);
    expect(moon.transitTrail.visible).toBe(true);
  });

  it('fades the actual transit moon during the final half second', () => {
    const jupiter = new THREE.Mesh();
    const venus = new THREE.Mesh();
    const moon = makeMoon('europa', 'jupiter', 1.8);

    updateOrreryMoons(
      new Map([['europa', moon]]), new Map([['jupiter', jupiter], ['venus', venus]]), {}, false,
      null, 1, false, 1, 1, {
        europa: { moonId: 'europa', status: 'in_transit', destinationPlanetId: 'venus',
          outcome: 'impact', departureYear: 2033, arrivalYear: 2043 },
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
      angle: 0.4,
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
      1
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
      new Map([['earth', earth]]), {}, false, 'moon', 0, false, 1,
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
      moons, new Map([['earth', earth], ['mars', mars]]), {}, false, 'mars', 0, false, 1,
    );
    expect(moon.mesh.visible).toBe(false);

    applyOrreryMoonCarouselPresentation(moons, {}, false, ['moon', 'earth', 'mars']);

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
    orbitSpeed: 0.008, angle: 0.4,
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

  it('includes the major requested Jupiter and Saturn moons', () => {
    const ids = new Set(moons.map((moon) => moon.id));
    for (const id of ['io', 'europa', 'rhea', 'iapetus', 'dione', 'tethys',
      'enceladus', 'mimas']) expect(ids.has(id as MoonData['id'])).toBe(true);
  });

  it('keeps outer-system moons small and outside their parent body or rings', () => {
    const outerMoons = moons.filter((moon) => ['jupiter', 'saturn'].includes(moon.nativeParentId));
    expect(outerMoons.every((moon) => moon.visual.visualRadius <= 0.1)).toBe(true);
    expect(outerMoons.filter((moon) => moon.nativeParentId === 'jupiter')
      .every((moon) => moon.visual.orbitRadius > 1.5)).toBe(true);
    expect(outerMoons.filter((moon) => moon.nativeParentId === 'saturn')
      .every((moon) => moon.visual.orbitRadius > 2.56)).toBe(true);
  });
});
