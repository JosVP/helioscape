import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { GeographicGeometry } from '@app/core/models/colonization-geometry.model';
import { buildOrreryRegionMask } from './orrery-region-mask-builder';
import { getRegionMaskPixelIndex } from './orrery-region-mask-uv';
import { getRegionPointerTargets, resolveOrreryRegionFromPointer } from './orrery-pointer';

describe('orrery region pointer resolver', () => {
  it('picks the CPU mask from the visible base sphere UV using canvas client bounds', () => {
    const canvas = makeCanvas();
    const camera = makeCamera();
    const planetMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32),
      new THREE.MeshBasicMaterial());
    planetMesh.updateMatrixWorld();
    const regionMask = buildOrreryRegionMask('synthetic', [{
      id: 'equatorial-region', geometry: polygon([[-20, -20], [20, -20], [20, 20], [-20, 20]]),
    }], { width: 36, height: 18 });
    const result = resolveOrreryRegionFromPointer(new MouseEvent('pointermove',
      { clientX: 60, clientY: 70 }), {
      camera, canvas, raycaster: new THREE.Raycaster(), pointer: new THREE.Vector2(),
      planetMesh, regionMask, targets: [planetMesh],
    });
    expect(result).toBe('equatorial-region');
    planetMesh.geometry.dispose();
    planetMesh.material.dispose();
  });

  it('does not click through a nearer non-planet occluder or an empty canvas region', () => {
    const canvas = makeCanvas();
    const camera = makeCamera();
    const planetMesh = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
    const occluder = new THREE.Mesh(new THREE.SphereGeometry(0.5), new THREE.MeshBasicMaterial());
    occluder.position.set(0.1, 0, 2);
    occluder.updateMatrixWorld();
    planetMesh.updateMatrixWorld();
    const regionMask = buildOrreryRegionMask('occlusion', [{
      id: 'target', geometry: polygon([[-45, -45], [45, -45], [45, 45], [-45, 45]]),
    }], { width: 8, height: 4 });
    const resolver = { camera, canvas, raycaster: new THREE.Raycaster(),
      pointer: new THREE.Vector2(), planetMesh, regionMask, targets: [planetMesh, occluder] };
    expect(resolveOrreryRegionFromPointer(new MouseEvent('pointermove',
      { clientX: 61, clientY: 71 }), resolver)).toBeNull();
    expect(resolveOrreryRegionFromPointer(new MouseEvent('pointermove',
      { clientX: 61, clientY: 71 }), { ...resolver, targets: [planetMesh] })).toBe('target');
    expect(resolveOrreryRegionFromPointer(new MouseEvent('pointermove',
      { clientX: 200, clientY: 70 }), { ...resolver, targets: [planetMesh] })).toBeNull();
    planetMesh.geometry.dispose();
    planetMesh.material.dispose();
    occluder.geometry.dispose();
    occluder.material.dispose();
  });

  it('only treats the hit face as an occluder when its own material writes depth', () => {
    const canvas = makeCanvas();
    const camera = makeCamera();
    const planetMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32),
      new THREE.MeshBasicMaterial());
    const geometry = new THREE.PlaneGeometry(2, 2);
    geometry.clearGroups();
    geometry.addGroup(0, 6, 1);
    geometry.addGroup(0, 0, 0);
    const materials = [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial({ visible: false })];
    const occluder = new THREE.Mesh(geometry, materials);
    occluder.position.z = 2;
    const scene = new THREE.Scene();
    scene.add(planetMesh, occluder);
    scene.updateMatrixWorld(true);
    const regionMask = buildOrreryRegionMask('occlusion', [{
      id: 'target', geometry: polygon([[-45, -45], [45, -45], [45, 45], [-45, 45]]),
    }], { width: 8, height: 4 });
    const resolver = { camera, canvas, raycaster: new THREE.Raycaster(),
      pointer: new THREE.Vector2(), planetMesh, regionMask,
      targets: getRegionPointerTargets(planetMesh) };
    const event = new MouseEvent('pointermove', { clientX: 61, clientY: 71 });
    expect(resolveOrreryRegionFromPointer(event, resolver)).toBe('target');
    materials[1].visible = true;
    expect(resolveOrreryRegionFromPointer(event, resolver)).toBeNull();
    materials[1].depthWrite = false;
    expect(resolveOrreryRegionFromPointer(event, resolver)).toBe('target');
    geometry.dispose();
    materials.forEach(material => material.dispose());
    planetMesh.geometry.dispose();
    planetMesh.material.dispose();
  });

  it('keeps projected anchors, raycast picking and packed labels aligned after rotation and zoom', () => {
    const canvas = makeCanvas();
    const camera = makeCamera();
    const planetMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 64),
      new THREE.MeshBasicMaterial());
    const regionMask = buildOrreryRegionMask('rotated', [{
      id: 'target', geometry: polygon([[55, -10], [95, -10], [95, 30], [55, 30]]),
    }], { width: 360, height: 180 });
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const longitude = THREE.MathUtils.degToRad(75);
    const latitude = THREE.MathUtils.degToRad(10);
    const anchor = new THREE.Vector3(Math.cos(latitude) * Math.sin(longitude),
      Math.sin(latitude), Math.cos(latitude) * Math.cos(longitude));
    for (const [rotation, distance] of [[-1.3, 3], [-1.1, 6]]) {
      planetMesh.rotation.y = rotation;
      planetMesh.updateMatrixWorld();
      camera.position.z = distance;
      camera.updateMatrixWorld();
      const projected = anchor.clone().applyMatrix4(planetMesh.matrixWorld).project(camera);
      const event = new MouseEvent('pointermove', {
        clientX: 10 + (projected.x + 1) * 50,
        clientY: 20 + (1 - projected.y) * 50,
      });
      expect(resolveOrreryRegionFromPointer(event, {
        camera, canvas, raycaster, pointer, planetMesh, regionMask, targets: [planetMesh],
      })).toBe('target');
      const hit = raycaster.intersectObject(planetMesh)[0];
      if (!hit?.uv) throw new Error('Expected base sphere UV');
      const texture = regionMask.createTextureData();
      const pixel = getRegionMaskPixelIndex(hit.uv.x, hit.uv.y, texture.width, texture.height);
      if (pixel === null) throw new Error('Expected region-mask pixel');
      const slot = texture.data[pixel * 4] + texture.data[pixel * 4 + 1] * 256;
      expect(slot).toBe(regionMask.getSlot('target'));
    }
    planetMesh.geometry.dispose();
    planetMesh.material.dispose();
  });
});

function makeCamera(): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 0, 5);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  return camera;
}

function makeCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(10, 20, 100, 100));
  return canvas;
}

function polygon(points: readonly (readonly [number, number])[]): GeographicGeometry {
  const coordinates = points.map(([longitude, latitude]) => [longitude, latitude] as const);
  const first = coordinates[0];
  if (!first) throw new Error('Polygon requires points');
  return { type: 'Polygon', coordinates: [[...coordinates, first]] };
}
