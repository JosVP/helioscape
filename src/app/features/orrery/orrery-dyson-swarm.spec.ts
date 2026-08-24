import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ORRERY_DYSON_SWARM_CONFIG } from './orrery-scene.config';
import { buildDysonSwarm, getDysonSwarmDotCount, updateDysonSwarm } from './orrery-dyson-swarm';

describe('Dyson swarm', () => {
  it('creates point panels above and below a protected empty ecliptic band', () => {
    const swarm = buildDysonSwarm(new THREE.Scene());
    const positions = swarm.points.geometry.getAttribute('position');

    expect(swarm.points.material.size).toBe(ORRERY_DYSON_SWARM_CONFIG.dotSizePx);
    expect(swarm.maxDotCount).toBe(50_000);
    for (let dotIndex = 0; dotIndex < 20; dotIndex += 1) {
      expect(Math.abs(positions.getY(dotIndex))).toBeGreaterThanOrEqual(
        ORRERY_DYSON_SWARM_CONFIG.protectedBandHalfHeight - 0.000_001,
      );
    }
  });

  it('maps each Dyson coverage percent to the configured panel count and grows paired rings symmetrically', () => {
    const swarm = buildDysonSwarm(new THREE.Scene());

    updateDysonSwarm(swarm, 0.5, 1_000);

    expect(getDysonSwarmDotCount(1, swarm.maxDotCount)).toBe(500);
    expect(swarm.points.geometry.drawRange.count).toBe(250);
    expect(swarm.group.rotation.y).toBeCloseTo(
      ORRERY_DYSON_SWARM_CONFIG.rotationRadiansPerMs * 1_000,
    );
  });

  it('caps panel count at the full visual swarm', () => {
    const swarm = buildDysonSwarm(new THREE.Scene());

    expect(getDysonSwarmDotCount(300, swarm.maxDotCount)).toBe(swarm.maxDotCount);
    expect(getDysonSwarmDotCount(-1, swarm.maxDotCount)).toBe(0);
  });

  it('injects shader logic for amber front faces and anthracite back faces', () => {
    const swarm = buildDysonSwarm(new THREE.Scene());
    const shader = {
      uniforms: {} as Record<string, unknown>,
      vertexShader: '#include <common>\n#include <project_vertex>',
      fragmentShader: '#include <common>\nvec4 diffuseColor = vec4( diffuse, opacity );',
    };

    swarm.points.material.onBeforeCompile(
      shader as unknown as THREE.WebGLProgramParametersWithUniforms,
      {} as THREE.WebGLRenderer,
    );

    expect(shader.uniforms['uDysonFrontColor']).toBeDefined();
    expect(shader.uniforms['uDysonBackColor']).toBeDefined();
    expect(shader.vertexShader).toContain('vDysonBackHemisphere');
    expect(shader.fragmentShader).toContain('mix(uDysonFrontColor, uDysonBackColor, vDysonBackHemisphere)');
    expect((shader.uniforms['uDysonBackColor'] as { value: THREE.Color }).value.getHexString()).toBe(
      ORRERY_DYSON_SWARM_CONFIG.backColor.slice(1),
    );
  });

  it('curves each hemisphere inward at the torus outer edge', () => {
    const swarm = buildDysonSwarm(new THREE.Scene());
    const positions = swarm.points.geometry.getAttribute('position');
    const dotsPerRingPair = ORRERY_DYSON_SWARM_CONFIG.dotsPerRingPair;
    const middleRing = Math.floor(ORRERY_DYSON_SWARM_CONFIG.ringPairCount / 2);
    const outerRing = ORRERY_DYSON_SWARM_CONFIG.ringPairCount - 1;
    const radiusAt = (ringPair: number): number => Math.hypot(
      positions.getX(ringPair * dotsPerRingPair),
      positions.getZ(ringPair * dotsPerRingPair),
    );

    expect(radiusAt(middleRing)).toBeGreaterThan(radiusAt(0));
    expect(radiusAt(outerRing)).toBeCloseTo(radiusAt(0), 5);
  });
});
