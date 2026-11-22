import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ATMOSPHERE_GLOW_FRAGMENT_SHADER } from './orrery-shaders';

const DEPTH_QUANTIZATION_BIAS = 2 / 2 ** 24;
const VIEWPORT_SIZE = 800;

interface DepthFixture {
  readonly camera: THREE.PerspectiveCamera | THREE.OrthographicCamera;
  readonly center: THREE.Vector3;
  readonly radius: number;
}

/** CPU reference for the shader's ray/sphere depth, including its outside-halo fallback. */
function depthAt(fixture: DepthFixture, x: number, y: number, radiusBias = 0): number {
  const { camera, center, radius } = fixture;
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(x, y), camera);
  const toCenter = center.clone().sub(ray.ray.origin);
  const along = toCenter.dot(ray.ray.direction);
  const perpendicular = toCenter.addScaledVector(ray.ray.direction, -along);
  const discriminant = radius ** 2 - perpendicular.lengthSq();
  const distance = along - Math.sqrt(Math.max(0, discriminant)) - radiusBias;
  const hit = ray.ray.at(distance, new THREE.Vector3()).project(camera);
  return hit.z * 0.5 + 0.5;
}

function pixelBias(fixture: DepthFixture, x: number, y: number): number {
  const step = 2 / VIEWPORT_SIZE;
  const dx = Math.abs(depthAt(fixture, x + step / 2, y) - depthAt(fixture, x - step / 2, y));
  const dy = Math.abs(depthAt(fixture, x, y + step / 2) - depthAt(fixture, x, y - step / 2));
  return dx + dy + DEPTH_QUANTIZATION_BIAS;
}

function perspectiveFixture(radius: number, distanceRatio: number): DepthFixture {
  const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 500);
  camera.updateMatrixWorld();
  return { camera, center: new THREE.Vector3(0, 0, -radius * distanceRatio), radius };
}

function projectedLimb(fixture: DepthFixture): number {
  const { camera, center, radius } = fixture;
  if (camera instanceof THREE.PerspectiveCamera) {
    const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    return radius / (Math.sqrt(center.z ** 2 - radius ** 2) * tangent);
  }
  return radius / camera.right;
}

describe('atmosphere antialiased depth', () => {
  it('uses window-depth derivatives, not a fixed world-radius offset', () => {
    expect(ATMOSPHERE_GLOW_FRAGMENT_SHADER).toContain('fwidth(surfaceDepth)');
    expect(ATMOSPHERE_GLOW_FRAGMENT_SHADER).toContain('2.0 / 16777216.0');
    expect(ATMOSPHERE_GLOW_FRAGMENT_SHADER).toContain('clamp(surfaceDepth - sampleBias, 0.0, 1.0)');
    expect(ATMOSPHERE_GLOW_FRAGMENT_SHADER).not.toContain('frontDistance - uSphereRadius');
    expect(ATMOSPHERE_GLOW_FRAGMENT_SHADER.indexOf('fwidth(surfaceDepth)'))
      .toBeLessThan(ATMOSPHERE_GLOW_FRAGMENT_SHADER.indexOf('discard;'));
  });

  it('reproduces fixed-bias self-occlusion on a zoomed Jupiter limb', () => {
    const fixture = perspectiveFixture(1.5, 4);
    const x = projectedLimb(fixture) * 0.96;
    const subsampleDepth = depthAt(fixture, x - 1 / VIEWPORT_SIZE, 0);
    const previousGlowDepth = depthAt(fixture, x, 0, fixture.radius * 0.0001);
    expect(previousGlowDepth).toBeGreaterThan(subsampleDepth);
    expect(depthAt(fixture, x, 0) - pixelBias(fixture, x, 0)).toBeLessThan(subsampleDepth);
  });

  it.each([0.35, 0.55, 0.7, 1.5])('covers MSAA samples for radius %s at different zoom levels', (radius) => {
    for (const distanceRatio of [3.5, 4, 8, 24]) {
      const fixture = perspectiveFixture(radius, distanceRatio);
      for (const limbRatio of [0, 0.75, 0.96, 0.99]) {
        const x = projectedLimb(fixture) * limbRatio;
        const glowDepth = depthAt(fixture, x, 0) - pixelBias(fixture, x, 0);
        for (const [dx, dy] of [[-0.375, -0.125], [0.125, -0.375], [-0.125, 0.375], [0.375, 0.125]]) {
          const sampleDepth = depthAt(fixture, x + dx * 2 / VIEWPORT_SIZE, dy * 2 / VIEWPORT_SIZE);
          expect(glowDepth).toBeLessThan(sampleDepth);
        }
      }
    }
  });

  it('covers orthographic limb samples without disabling scene depth testing', () => {
    const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 500);
    camera.updateMatrixWorld();
    const fixture: DepthFixture = { camera, center: new THREE.Vector3(0, 0, -6), radius: 1.5 };
    const x = projectedLimb(fixture) * 0.98;
    expect(depthAt(fixture, x, 0) - pixelBias(fixture, x, 0))
      .toBeLessThan(depthAt(fixture, x - 1 / VIEWPORT_SIZE, 0));
  });

  it('keeps a nearby foreground moon closer than the biased glow', () => {
    const fixture = perspectiveFixture(1.5, 4);
    const moon: DepthFixture = { ...fixture, center: new THREE.Vector3(0, 0, -4), radius: 0.15 };
    const glowDepth = depthAt(fixture, 0, 0) - pixelBias(fixture, 0, 0);
    expect(depthAt(moon, 0, 0)).toBeLessThan(glowDepth);
    expect(glowDepth).toBeGreaterThan(0);
  });
});