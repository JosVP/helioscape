// @vitest-environment jsdom
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { buildAtmosphereGlow } from './orrery-atmosphere.builder';
import { updateOrreryAtmosphereGlow } from './orrery-atmosphere-frame';
import { disposeScene } from './orrery-disposal';
import { DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG, ORRERY_ATMOSPHERE_GLOW_TRANSFORM,
  PLANET_ORBITS } from './orrery-scene.config';
import { makePlanetData } from './orrery-scene.spec-helpers';
import type { PlanetData } from '@app/core/models';
import planetsJson from '../../../../public/data/planets.json';

describe('orrery atmosphere builder and frame', () => {
  it('creates a depth-tested additive narrow rim without writing depth', () => {
    const scene = new THREE.Scene();
    const glow = buildAtmosphereGlow(scene, makePlanetData(), PLANET_ORBITS['earth'],
      DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG.atmosphereGlow);
    expect(glow).not.toBeNull();
    expect(glow?.mesh.geometry).toBeInstanceOf(THREE.PlaneGeometry);
    expect(glow?.material).toBeInstanceOf(THREE.ShaderMaterial);
    expect(glow?.material.blending).toBe(THREE.AdditiveBlending);
    expect(glow?.material.depthWrite).toBe(false);
    expect(glow?.material.depthTest).toBe(true);
    expect(glow?.material.uniforms.uOpacity.value).toBe(0);
    expect(glow?.material.uniforms.uFocusOpacity.value).toBe(1);
    expect(glow?.texture).toBeInstanceOf(THREE.CanvasTexture);
    expect(glow?.material.uniforms.uGlowTexture.value).toBe(glow?.texture);
    expect(glow?.texture.image.width).toBe(1024);
    const scale = PLANET_ORBITS['earth'].visualRadius * ORRERY_ATMOSPHERE_GLOW_TRANSFORM.scale;
    expect(glow?.mesh.scale.x).toBeCloseTo(scale);
    expect(glow?.mesh.scale.y).toBeCloseTo(scale);
    expect(glow?.mesh.renderOrder).toBe(18);
    expect(scene.children).toContain(glow?.mesh);
    // Contract checks only: compiling and visually checking GLSL still requires WebGL.
    expect(glow?.material.fragmentShader).toContain('gl_FragDepth =');
    expect(glow?.material.fragmentShader).toContain('sqrt(max(0.0, discriminant))');
  });

  it('creates a dormant resource with a pale fallback when planet data has no atmosphere', () => {
    const scene = new THREE.Scene();
    const data = makePlanetData();
    data.initialState.atmosphereColor = '#000000';
    data.visual.baseColor = '#8c7f73';
    data.visual.atmosphereGlow = { enabled: false, intensity: 0 };
    const glow = buildAtmosphereGlow(scene, data, PLANET_ORBITS['earth'],
      DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG.atmosphereGlow);
    const paleFallback = new THREE.Color('#8c7f73').lerp(new THREE.Color('#ffffff'), 0.25);
    expect(glow?.material.uniforms.uColor.value.equals(paleFallback)).toBe(true);
    expect(glow?.material.uniforms.uOpacity.value).toBe(0);
    expect(scene.children).toContain(glow?.mesh);
  });

  it('gives real-catalog Mars a pale visible-strength rim and retains zero-pressure suppression', () => {
    const data = (planetsJson as unknown as PlanetData[]).find((planet) => planet.id === 'mars');
    if (!data) throw new Error('Expected Mars catalog data');
    const scene = new THREE.Scene();
    const config = PLANET_ORBITS['mars'];
    const glow = buildAtmosphereGlow(scene, data, config,
      DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG.atmosphereGlow);
    if (!glow) throw new Error('Expected Mars atmosphere');
    const camera = new THREE.PerspectiveCamera(33, 16 / 9);
    camera.position.set(1, 1, 3);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const update = (pressure: number): void => updateOrreryAtmosphereGlow({
      x: 0, z: 15.8, planetPosition: new THREE.Vector3(), camera,
      configRadius: config.visualRadius, staticPlanet: data, atmospherePressure: pressure,
      visualParams: undefined, atmosphereGlow: glow,
      visualEffectsConfig: DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG,
      glowWorldPosition: new THREE.Vector3(), glowSunWorldPosition: new THREE.Vector3(),
      glowScreenPosition: new THREE.Vector3(), glowSunScreenPosition: new THREE.Vector3(),
    });
    update(data.initialState.atmospherePressure);
    const initialOpacity = glow.material.uniforms.uOpacity.value;
    expect(glow.mesh.visible).toBe(true);
    expect(initialOpacity).toBeGreaterThan(0.35);
    expect(initialOpacity).toBeLessThan(0.5);
    const color = glow.material.uniforms.uColor.value;
    expect(Math.min(color.r, color.g, color.b)).toBeGreaterThan(0.25);
    update(1);
    expect(glow.material.uniforms.uOpacity.value).toBeGreaterThan(initialOpacity);
    update(0);
    expect(glow.mesh.visible).toBe(false);
    expect(glow.material.uniforms.uOpacity.value).toBe(0);
    disposeScene(scene, { dispose: vi.fn() } as unknown as THREE.WebGLRenderer);
  });

  it('does not pop off behind the Sun and sends the original sphere center to depth shading', () => {
    const scene = new THREE.Scene();
    const data = makePlanetData();
    const glow = buildAtmosphereGlow(scene, data, PLANET_ORBITS['earth'],
      DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG.atmosphereGlow);
    if (!glow) throw new Error('Expected enabled atmosphere');
    const camera = new THREE.PerspectiveCamera(33, 16 / 9);
    camera.position.set(0, 0.01, 30);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const position = new THREE.Vector3(0, 0, -11);
    const update = (pressure: number): void => updateOrreryAtmosphereGlow({
      x: 0, z: -11, planetPosition: position, camera, configRadius: 0.7,
      staticPlanet: data, atmospherePressure: pressure, visualParams: undefined,
      atmosphereGlow: glow, visualEffectsConfig: DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG,
      glowWorldPosition: new THREE.Vector3(), glowSunWorldPosition: new THREE.Vector3(),
      glowScreenPosition: new THREE.Vector3(), glowSunScreenPosition: new THREE.Vector3(),
    });
    update(1);
    expect(glow.mesh.visible).toBe(true);
    expect(glow.material.uniforms.uSphereCenterView.value.distanceTo(
      position.clone().applyMatrix4(camera.matrixWorldInverse))).toBeCloseTo(0);
    expect(glow.material.uniforms.uSphereRadius.value).toBe(0.7);
    expect(glow.material.uniforms.uPerspective.value).toBe(true);
    expect(glow.mesh.position.distanceTo(position)).toBeGreaterThan(0);
    expect(position.toArray()).toEqual([0, 0, -11]);
    update(0);
    expect(glow.mesh.visible).toBe(false);
  });

  it('disposes the atmosphere geometry, shader and texture with the scene', () => {
    const scene = new THREE.Scene();
    const glow = buildAtmosphereGlow(scene, makePlanetData(), PLANET_ORBITS['earth'],
      DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG.atmosphereGlow);
    if (!glow) throw new Error('Expected enabled atmosphere');
    const geometry = vi.spyOn(glow.mesh.geometry, 'dispose');
    const material = vi.spyOn(glow.material, 'dispose');
    const texture = vi.spyOn(glow.texture, 'dispose');
    disposeScene(scene, { dispose: vi.fn() } as unknown as THREE.WebGLRenderer);
    expect(geometry).toHaveBeenCalledOnce();
    expect(material).toHaveBeenCalledOnce();
    expect(texture).toHaveBeenCalledOnce();
  });
});