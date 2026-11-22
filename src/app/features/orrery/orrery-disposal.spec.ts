import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { disposeScene } from './orrery-disposal';

describe('orrery scene instanced mesh disposal', () => {
  function createRenderer(): THREE.WebGLRenderer {
    // No WebGL context is needed to exercise scene-owned resource cleanup.
    const renderer = Object.create(THREE.WebGLRenderer.prototype) as THREE.WebGLRenderer;
    renderer.dispose = vi.fn();
    return renderer;
  }

  it('dispatches one dispose event per nested instanced mesh and releases scene resources', () => {
    const scene = new THREE.Scene();
    const group = new THREE.Group();
    const geometry = new THREE.BoxGeometry();
    const texture = new THREE.Texture();
    const material = new THREE.MeshBasicMaterial({ map: texture });
    const mesh = new THREE.InstancedMesh(geometry, material, 3);
    mesh.setColorAt(0, new THREE.Color('white'));
    const instanceDisposed = vi.fn();
    const geometryDisposed = vi.fn();
    const materialDisposed = vi.fn();
    const textureDisposed = vi.fn();
    mesh.addEventListener('dispose', instanceDisposed);
    geometry.addEventListener('dispose', geometryDisposed);
    material.addEventListener('dispose', materialDisposed);
    texture.addEventListener('dispose', textureDisposed);
    group.add(mesh);
    scene.add(group);
    const renderer = createRenderer();

    disposeScene(scene, renderer);

    expect(instanceDisposed).toHaveBeenCalledOnce();
    expect(geometryDisposed).toHaveBeenCalledOnce();
    expect(materialDisposed).toHaveBeenCalledOnce();
    expect(textureDisposed).toHaveBeenCalledOnce();
    expect(material.map).toBeNull();
    expect(renderer.dispose).toHaveBeenCalledOnce();
  });

  it('disposes each instanced mesh once even with shared resources and repeated cleanup', () => {
    const scene = new THREE.Scene();
    const geometry = new THREE.BoxGeometry();
    const material = new THREE.MeshBasicMaterial();
    const first = new THREE.InstancedMesh(geometry, material, 2);
    const second = new THREE.InstancedMesh(geometry, material, 2);
    const firstDisposed = vi.fn();
    const secondDisposed = vi.fn();
    first.addEventListener('dispose', firstDisposed);
    second.addEventListener('dispose', secondDisposed);
    scene.add(first, second, new THREE.Mesh(geometry, material));
    const renderer = createRenderer();

    disposeScene(scene, renderer);
    disposeScene(scene, renderer);

    expect(firstDisposed).toHaveBeenCalledOnce();
    expect(secondDisposed).toHaveBeenCalledOnce();
  });

  it('retains regular mesh and background texture cleanup', () => {
    const scene = new THREE.Scene();
    const geometry = new THREE.BoxGeometry();
    const material = new THREE.MeshBasicMaterial();
    const background = new THREE.Texture();
    const geometryDisposed = vi.fn();
    const materialDisposed = vi.fn();
    const backgroundDisposed = vi.fn();
    geometry.addEventListener('dispose', geometryDisposed);
    material.addEventListener('dispose', materialDisposed);
    background.addEventListener('dispose', backgroundDisposed);
    scene.background = background;
    scene.add(new THREE.Mesh(geometry, material));

    disposeScene(scene, createRenderer());

    expect(geometryDisposed).toHaveBeenCalledOnce();
    expect(materialDisposed).toHaveBeenCalledOnce();
    expect(backgroundDisposed).toHaveBeenCalledOnce();
    expect(scene.background).toBeNull();
  });
});