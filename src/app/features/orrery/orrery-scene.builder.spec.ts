// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { DEFAULT_ORRERY_CAMERA_CONFIG, DEFAULT_ORRERY_GRID_OPTIONS,
  PLANET_ORBITS } from './orrery-scene.config';
import { buildEclipticGrid, createCamera, disposeScene,
  loadOrrerySvgTexture } from './orrery-scene.builder';
import type { OrreryPlanetMaterial } from './orrery-scene.types';

function attributeArray(object: THREE.Object3D): Float32Array {
  const lines = object as THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  return lines.geometry.getAttribute('position').array as Float32Array;
}

describe('orrery scene builder', () => {
  it('uses perspective projection so orbit spacing has depth', () => {
    const camera = createCamera(16 / 9);
    expect(camera).toBeInstanceOf(THREE.PerspectiveCamera);
    expect(camera.fov).toBe(DEFAULT_ORRERY_CAMERA_CONFIG.fov);
    expect(camera.aspect).toBeCloseTo(16 / 9);
  });

  it('aligns grid rings to configured orbit radii and toggles spokes', () => {
    const scene = new THREE.Scene();
    const count = Object.keys(PLANET_ORBITS).filter((id) => id !== 'pluto').length;
    const grid = buildEclipticGrid(scene, PLANET_ORBITS,
      { color: '#6091aa', opacity: 0.14, showRadialSpokes: false });
    const positions = attributeArray(grid);
    expect(grid).toBeInstanceOf(THREE.LineSegments);
    expect(positions[0]).toBe(PLANET_ORBITS['mercury'].orreryRadius);
    expect(positions[1]).toBeCloseTo(DEFAULT_ORRERY_GRID_OPTIONS.yOffset);
    expect(positions).toHaveLength(count * 96 * 2 * 3);
    expect(scene.children).toContain(grid);
  });

  it('adds radial grid spoke segments when enabled', () => {
    const count = Object.keys(PLANET_ORBITS).filter((id) => id !== 'pluto').length;
    const grid = buildEclipticGrid(new THREE.Scene(), PLANET_ORBITS,
      { color: '#6091aa', showRadialSpokes: true, radialSpokeCount: 6 });
    expect(attributeArray(grid)).toHaveLength((count * 96 + 6) * 2 * 3);
  });

  it('loads and configures a disposable SVG texture from a path', () => {
    const loadedTexture = new THREE.Texture(new Image());
    const load = vi.spyOn(THREE.TextureLoader.prototype, 'load').mockReturnValue(loadedTexture);
    const texture = loadOrrerySvgTexture('/assets/ai/svg/planets/textures/test-world.svg', 'test-world');
    expect(load).toHaveBeenCalledWith('/assets/ai/svg/planets/textures/test-world.svg');
    expect(texture).toBe(loadedTexture);
    expect(texture.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(texture.wrapS).toBe(THREE.RepeatWrapping);
    expect(texture.wrapT).toBe(THREE.ClampToEdgeWrapping);
    expect(texture.name).toBe('test-world-svg-texture');
    expect(texture.version).toBe(0);
  });

  it('disposes background textures and non-mesh render objects', () => {
    const scene = new THREE.Scene();
    const background = new THREE.Texture();
    const backgroundDispose = vi.spyOn(background, 'dispose');
    scene.background = background;
    const pointsGeometry = new THREE.BufferGeometry();
    const pointsMaterial = new THREE.PointsMaterial();
    const pointsGeometryDispose = vi.spyOn(pointsGeometry, 'dispose');
    const pointsMaterialDispose = vi.spyOn(pointsMaterial, 'dispose');
    scene.add(new THREE.Points(pointsGeometry, pointsMaterial));
    const lineGeometry = new THREE.BufferGeometry();
    const lineMaterial = new THREE.LineBasicMaterial();
    const lineGeometryDispose = vi.spyOn(lineGeometry, 'dispose');
    const lineMaterialDispose = vi.spyOn(lineMaterial, 'dispose');
    scene.add(new THREE.LineSegments(lineGeometry, lineMaterial));
    const meshGeometry = new THREE.SphereGeometry(1, 8, 8);
    const materialMap = new THREE.CanvasTexture(document.createElement('canvas'));
    const materialMapDispose = vi.spyOn(materialMap, 'dispose');
    const meshMaterial = new THREE.MeshBasicMaterial({ map: materialMap });
    const meshGeometryDispose = vi.spyOn(meshGeometry, 'dispose');
    const meshMaterialDispose = vi.spyOn(meshMaterial, 'dispose');
    scene.add(new THREE.Mesh(meshGeometry, meshMaterial));
    const shaderBaseTexture = new THREE.Texture();
    const shaderLayerTexture = new THREE.Texture();
    const shaderBaseDispose = vi.spyOn(shaderBaseTexture, 'dispose');
    const shaderLayerDispose = vi.spyOn(shaderLayerTexture, 'dispose');
    const shaderMaterial = new THREE.ShaderMaterial({ uniforms: {
      uBaseTexture: { value: shaderBaseTexture }, uLayerTexture: { value: shaderLayerTexture },
    } }) as OrreryPlanetMaterial;
    const shaderMaterialDispose = vi.spyOn(shaderMaterial, 'dispose');
    scene.add(new THREE.Mesh(new THREE.BufferGeometry(), shaderMaterial));
    const spriteTexture = new THREE.CanvasTexture(document.createElement('canvas'));
    const spriteTextureDispose = vi.spyOn(spriteTexture, 'dispose');
    const spriteMaterial = new THREE.SpriteMaterial({ map: spriteTexture });
    const spriteMaterialDispose = vi.spyOn(spriteMaterial, 'dispose');
    scene.add(new THREE.Sprite(spriteMaterial));
    const renderer = { dispose: vi.fn() } as unknown as THREE.WebGLRenderer;
    disposeScene(scene, renderer);
    expect(backgroundDispose).toHaveBeenCalledOnce();
    expect(scene.background).toBeNull();
    expect(pointsGeometryDispose).toHaveBeenCalledOnce();
    expect(pointsMaterialDispose).toHaveBeenCalledOnce();
    expect(lineGeometryDispose).toHaveBeenCalledOnce();
    expect(lineMaterialDispose).toHaveBeenCalledOnce();
    expect(meshGeometryDispose).toHaveBeenCalledOnce();
    expect(materialMapDispose).toHaveBeenCalledOnce();
    expect(meshMaterial.map).toBeNull();
    expect(meshMaterialDispose).toHaveBeenCalledOnce();
    expect(shaderBaseDispose).toHaveBeenCalledOnce();
    expect(shaderLayerDispose).toHaveBeenCalledOnce();
    expect(shaderMaterialDispose).toHaveBeenCalledOnce();
    expect(spriteTextureDispose).toHaveBeenCalledOnce();
    expect(spriteMaterialDispose).toHaveBeenCalledOnce();
    expect(renderer.dispose).toHaveBeenCalledOnce();
  });
});
