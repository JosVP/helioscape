// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { buildSun, buildSunGlow, buildSunShine } from './orrery-scene.builder';
import { DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG, ORRERY_SUN_RADIUS } from './orrery-scene.config';

describe('orrery Sun builder', () => {
  it('renders the Sun with an unlit visible texture', () => {
    const scene = new THREE.Scene();
    const texture = new THREE.Texture(new Image());
    vi.spyOn(THREE.TextureLoader.prototype, 'load').mockReturnValue(texture);
    buildSun(scene);
    const mesh = scene.children[0] as THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
    expect(mesh.geometry.parameters.radius).toBe(ORRERY_SUN_RADIUS);
    expect(mesh.material).toBeInstanceOf(THREE.MeshBasicMaterial);
    expect(mesh.material.map).toBe(texture);
    expect(mesh.material.toneMapped).toBe(false);
  });

  it('creates an additive glow sprite with a canvas texture', () => {
    const scene = new THREE.Scene();
    const glow = buildSunGlow(scene,
      { ...DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG.sunGlow, color: '#ffbe76' });
    expect(glow).not.toBeNull();
    expect(glow?.sprite).toBeInstanceOf(THREE.Sprite);
    expect(glow?.texture).toBeInstanceOf(THREE.CanvasTexture);
    expect(glow?.material.blending).toBe(THREE.AdditiveBlending);
    expect(glow?.material.depthWrite).toBe(false);
    expect(glow?.material.depthTest).toBe(true);
    expect(glow?.sprite.scale.x).toBe(DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG.sunGlow.size);
    expect(glow?.sprite.renderOrder).toBe(20);
    expect(glow?.texture.image.width).toBe(256);
    expect(scene.children).toContain(glow?.sprite);
  });

  it('creates a large depth-tested radial shine sprite', () => {
    const scene = new THREE.Scene();
    const shine = buildSunShine(scene,
      { ...DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG.sunShine, color: '#ffbe76' });
    expect(shine).not.toBeNull();
    expect(shine?.sprite).toBeInstanceOf(THREE.Sprite);
    expect(shine?.texture).toBeInstanceOf(THREE.CanvasTexture);
    expect(shine?.material.blending).toBe(THREE.AdditiveBlending);
    expect(shine?.material.depthWrite).toBe(false);
    expect(shine?.material.depthTest).toBe(true);
    expect(shine?.sprite.scale.x).toBe(DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG.sunShine.size);
    expect(shine?.sprite.renderOrder).toBeLessThan(20);
    expect(shine?.texture.image.width).toBe(512);
    expect(scene.children).toContain(shine?.sprite);
  });

  it('omits glow when disabled', () => {
    const scene = new THREE.Scene();
    expect(buildSunGlow(scene, { ...DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG.sunGlow,
      enabled: false, color: '#ffbe76' })).toBeNull();
    expect(scene.children).toHaveLength(0);
  });

  it('omits shine when disabled', () => {
    const scene = new THREE.Scene();
    expect(buildSunShine(scene, { ...DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG.sunShine,
      enabled: false, color: '#ffbe76' })).toBeNull();
    expect(scene.children).toHaveLength(0);
  });
});