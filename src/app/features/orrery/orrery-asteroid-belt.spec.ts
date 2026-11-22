// @vitest-environment jsdom

import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { buildAsteroidBelt, updateAsteroidBelt } from './orrery-asteroid-belt';
import { ASTEROID_FRAGMENT_SHADER, ASTEROID_VERTEX_SHADER } from './orrery-asteroid-shaders';
import { ORRERY_ASTEROID_BELT_CONFIG, ORRERY_ASTEROID_TEXTURE_PATHS } from './orrery-scene.config';

describe('orrery asteroid belt', () => {
  it('uses five textured instance batches with low-detail shared shapes', () => {
    const scene = new THREE.Scene();
    const textures = ORRERY_ASTEROID_TEXTURE_PATHS.map(() => new THREE.Texture(new Image()));
    const loadSpy = vi.spyOn(THREE.TextureLoader.prototype, 'load');
    textures.forEach((texture) => loadSpy.mockReturnValueOnce(texture));

    const belt = buildAsteroidBelt(scene);
    const meshes = belt.group.children as THREE.InstancedMesh<
      THREE.IcosahedronGeometry,
      THREE.ShaderMaterial
    >[];

    expect(scene.children).toContain(belt.group);
    expect(meshes).toHaveLength(ORRERY_ASTEROID_TEXTURE_PATHS.length);
    const totalAsteroidCount = ORRERY_ASTEROID_TEXTURE_PATHS.length *
      ORRERY_ASTEROID_BELT_CONFIG.asteroidsPerTexture;
    expect(meshes.reduce((count, mesh) => count + mesh.count, 0)).toBe(totalAsteroidCount);
    expect(
      meshes.every(
        (mesh) => mesh.geometry.parameters.detail === ORRERY_ASTEROID_BELT_CONFIG.geometryDetail,
      ),
    ).toBe(true);
    expect(meshes.every((mesh) => mesh.userData['interactionKind'] === 'ambient-belt')).toBe(true);
    expect(belt.materials.map((material) => material.uniforms.uTexture.value)).toEqual(textures);
    expect(loadSpy.mock.calls.map(([path]) => path)).toEqual(ORRERY_ASTEROID_TEXTURE_PATHS);
  });

  it('places deterministic asteroids between cleared Mars and Jupiter systems', () => {
    vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation(() => new THREE.Texture());
    const firstBelt = buildAsteroidBelt(new THREE.Scene());
    const secondBelt = buildAsteroidBelt(new THREE.Scene());
    const firstMesh = firstBelt.group.children[0] as THREE.InstancedMesh;
    const secondMesh = secondBelt.group.children[0] as THREE.InstancedMesh;
    const firstMatrix = new THREE.Matrix4();
    const secondMatrix = new THREE.Matrix4();
    const position = new THREE.Vector3();

    for (let index = 0; index < firstMesh.count; index += 1) {
      firstMesh.getMatrixAt(index, firstMatrix);
      secondMesh.getMatrixAt(index, secondMatrix);
      position.setFromMatrixPosition(firstMatrix);
      const radius = Math.hypot(position.x, position.z);

      expect(firstMatrix.elements).toEqual(secondMatrix.elements);
      expect(radius).toBeGreaterThanOrEqual(ORRERY_ASTEROID_BELT_CONFIG.innerRadius);
      expect(radius).toBeLessThanOrEqual(ORRERY_ASTEROID_BELT_CONFIG.outerRadius);
      expect(Math.abs(position.y)).toBeLessThanOrEqual(ORRERY_ASTEROID_BELT_CONFIG.height / 2);
    }
  });

  it('uses Kepler-derived orbital periods, varied spin, and GPU Sun lighting', () => {
    vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation(() => new THREE.Texture());
    const belt = buildAsteroidBelt(new THREE.Scene());
    const mesh = belt.group.children[0] as THREE.InstancedMesh;
    const periods = mesh.geometry.getAttribute('aOrbitalPeriod').array as Float32Array;
    const spinRates = mesh.geometry.getAttribute('aSpinRate').array as Float32Array;
    const minimumPeriod = Math.pow(ORRERY_ASTEROID_BELT_CONFIG.innerSemiMajorAxisAu, 1.5);
    const maximumPeriod = Math.pow(ORRERY_ASTEROID_BELT_CONFIG.outerSemiMajorAxisAu, 1.5);

    expect(new Set(periods).size).toBeGreaterThan(1);
    expect(Math.min(...periods)).toBeGreaterThanOrEqual(minimumPeriod);
    expect(Math.max(...periods)).toBeLessThanOrEqual(maximumPeriod);
    expect(new Set(spinRates).size).toBeGreaterThan(1);
    expect(ASTEROID_VERTEX_SHADER).toContain('uOrbitSpeedFactor / aOrbitalPeriod');
    expect(ASTEROID_VERTEX_SHADER).toContain('aSpinRate');
    expect(ASTEROID_FRAGMENT_SHADER).toContain('normalize(-vWorldPosition)');

    updateAsteroidBelt(belt, 1000);
    expect(belt.materials[0]?.uniforms.uVisualFrames.value).toBeCloseTo(60);
  });
});
