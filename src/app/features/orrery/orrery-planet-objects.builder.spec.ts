// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { buildPlanetObjects } from './orrery-scene.builder';
import { DEFAULT_ORRERY_DAY_NIGHT_LIGHTING_OPTIONS, ORRERY_ORBIT_RING_CONFIG,
  ORRERY_PLANET_GEOMETRY_CONFIG, PLANET_ORBITS } from './orrery-scene.config';
import { makePlanetData } from './orrery-scene.spec-helpers';
import { createPlanetDayNightMaterial } from './orrery-planet-materials';

describe('orrery planet object builder', () => {
  it('uses passed orbit color and opacity', () => {
    const scene = new THREE.Scene();
    const { orbitMesh, orbitMaterial } = buildPlanetObjects(scene, makePlanetData(),
      PLANET_ORBITS['earth'], { color: '#123456', opacity: 0.33 });
    expect(orbitMesh).toBeInstanceOf(THREE.Mesh);
    expect(orbitMesh.geometry).toBeInstanceOf(THREE.RingGeometry);
    expect(orbitMesh.userData['planetId']).toBe('earth');
    expect(orbitMesh.userData['interactionKind']).toBe('orbit');
    expect(orbitMaterial).toBeInstanceOf(THREE.ShaderMaterial);
    expect(`#${orbitMaterial.uniforms.uColor.value.getHexString()}`).toBe('#123456');
    expect(orbitMaterial.uniforms.uOpacity.value).toBe(0.33);
    expect(orbitMaterial.uniforms.uRadius.value).toBe(PLANET_ORBITS['earth'].orreryRadius);
    expect(orbitMaterial.uniforms.uLineWidthPx.value).toBe(ORRERY_ORBIT_RING_CONFIG.lineWidthPx);
    expect(orbitMaterial.transparent).toBe(true);
    expect(orbitMaterial.depthWrite).toBe(false);
    expect(orbitMaterial.side).toBe(THREE.DoubleSide);
    expect(scene.children).toContain(orbitMesh);
  });

  it('adds a wider invisible orbit hit proxy with the planet id', () => {
    const scene = new THREE.Scene();
    const { orbitHitMesh } = buildPlanetObjects(scene, makePlanetData(), PLANET_ORBITS['earth'],
      { color: '#123456', opacity: 0.33 });
    expect(orbitHitMesh).toBeInstanceOf(THREE.Mesh);
    expect(orbitHitMesh.visible).toBe(true);
    expect(orbitHitMesh.userData['planetId']).toBe('earth');
    expect(orbitHitMesh.userData['interactionKind']).toBe('orbit-hit');
    expect(orbitHitMesh.material.opacity).toBe(0);
    expect(orbitHitMesh.material.transparent).toBe(true);
    expect(orbitHitMesh.material.colorWrite).toBe(false);
    expect(orbitHitMesh.geometry.parameters.tube).toBeGreaterThan(0);
    expect(scene.children).toContain(orbitHitMesh);
  });

  it('composites all surface layers in one sphere material', () => {
    const scene = new THREE.Scene();
    const baseTexture = new THREE.Texture(new Image());
    const cloudTexture = new THREE.Texture(new Image());
    const cityLightsTexture = new THREE.Texture(new Image());
    vi.spyOn(THREE.TextureLoader.prototype, 'load').mockReturnValueOnce(baseTexture)
      .mockReturnValueOnce(cloudTexture).mockReturnValueOnce(cityLightsTexture);
    const { planetMesh, planetMaterial } = buildPlanetObjects(scene, makePlanetData(true),
      PLANET_ORBITS['earth'], { color: '#123456', opacity: 0.33 });
    expect(planetMaterial).toBeInstanceOf(THREE.ShaderMaterial);
    const geometry = planetMesh.geometry;
    expect(geometry).toBeInstanceOf(THREE.SphereGeometry);
    if (!(geometry instanceof THREE.SphereGeometry)) throw new Error('Expected sphere geometry');
    expect(geometry.parameters.widthSegments).toBe(ORRERY_PLANET_GEOMETRY_CONFIG.widthSegments);
    expect(geometry.parameters.heightSegments).toBe(ORRERY_PLANET_GEOMETRY_CONFIG.heightSegments);
    expect(planetMaterial.uniforms.uBaseTexture.value).toBe(baseTexture);
    expect(planetMaterial.uniforms.uHasBaseTexture.value).toBe(true);
    expect(`#${planetMaterial.uniforms.uBaseColor.value.getHexString()}`).toBe('#3a7ab8');
    expect(planetMaterial.uniforms.uTerminatorSoftness.value)
      .toBe(DEFAULT_ORRERY_DAY_NIGHT_LIGHTING_OPTIONS.terminatorSoftness);
    expect(planetMaterial.uniforms.uLitBrightness.value).toBe(1.5);
    expect(planetMaterial.uniforms.uShadowOpacity.value).toBe(0.98);
    expect(planetMaterial.uniforms.uTerminatorSoftness.value).toBeGreaterThan(0.3);
    expect(planetMaterial.dithering).toBe(true);
    expect(planetMaterial.uniforms.uCloudTexture.value).toBe(cloudTexture);
    expect(planetMaterial.uniforms.uHasCloudTexture.value).toBe(true);
    expect(planetMaterial.uniforms.uCityLightsTexture.value).toBe(cityLightsTexture);
    expect(planetMaterial.uniforms.uHasCityLightsTexture.value).toBe(true);
    expect(planetMaterial.fragmentShader).toContain('surface = blendLayer');
    expect(scene.children.filter((child) => child.userData['planetId'] === 'earth')).toHaveLength(4);
  });

  it('falls back to base color when no texture path exists', () => {
    const { planetMaterial } = buildPlanetObjects(new THREE.Scene(), makePlanetData(),
      PLANET_ORBITS['earth'], { color: '#123456', opacity: 0.33 });
    expect(planetMaterial).toBeInstanceOf(THREE.ShaderMaterial);
    expect(planetMaterial.uniforms.uHasBaseTexture.value).toBe(false);
    expect(`#${planetMaterial.uniforms.uBaseColor.value.getHexString()}`).toBe('#3a7ab8');
  });

  it('does not load obsolete hex textures even when still present in authored data', () => {
    const planet = makePlanetData();
    planet.visual.layerTextures['honeycomb'] = '/unused-hex-overlay.svg';
    const loader = vi.spyOn(THREE.TextureLoader.prototype, 'load').mockClear();
    const material = createPlanetDayNightMaterial(planet);

    expect(loader).not.toHaveBeenCalled();
    expect(material.uniforms['uHoneycombTexture']).toBeUndefined();
    expect(material.uniforms['uHasHoneycombTexture']).toBeUndefined();
    expect(material.uniforms['uHoneycombOpacity']).toBeUndefined();
    material.dispose();
    loader.mockRestore();
  });

  it('preserves explicit lighting overrides and unlit preview support', () => {
    const material = createPlanetDayNightMaterial(makePlanetData(), {
      lightingEnabled: false, litSideBrightness: 1.2, terminatorSoftness: 0.2,
      darkSideShadowOpacity: 0.9, darkSideShadowTint: '#112233',
    });

    expect(material.uniforms.uLightingEnabled.value).toBe(false);
    expect(material.uniforms.uLitBrightness.value).toBe(1.2);
    expect(material.uniforms.uTerminatorSoftness.value).toBe(0.2);
    expect(material.uniforms.uShadowOpacity.value).toBe(0.9);
    expect(material.uniforms.uShadowTint.value.getHexString()).toBe('112233');
    material.dispose();
  });
});