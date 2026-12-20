import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { projectColonizationMarker } from './orrery-colonization-markers';

describe('colonization marker globe occlusion', () => {
  it('shows elevated markers beyond the surface horizon until the globe blocks them', () => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    mesh.updateMatrixWorld();

    expect(projectColonizationMarker({ latitude: 0, longitude: 90 }, 1, mesh, camera, 1.32).visible)
      .toBe(true);
    expect(projectColonizationMarker({ latitude: 0, longitude: 120 }, 1, mesh, camera, 1.32).visible)
      .toBe(false);
    expect(projectColonizationMarker({ latitude: 0, longitude: 90 }, 1, mesh, camera).visible)
      .toBe(false);

    mesh.rotation.y = Math.PI / 2;
    mesh.updateMatrixWorld();
    expect(projectColonizationMarker({ latitude: 0, longitude: 0 }, 1, mesh, camera, 1.32).visible)
      .toBe(true);
    mesh.geometry.dispose();
    mesh.material.dispose();
  });

  it('uses parallel sight lines with an orthographic camera', () => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
    const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 100);
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    mesh.updateMatrixWorld();
    expect(projectColonizationMarker({ latitude: 0, longitude: 80 }, 1, mesh, camera).visible)
      .toBe(true);
    expect(projectColonizationMarker({ latitude: 0, longitude: 100 }, 1, mesh, camera).visible)
      .toBe(false);
    mesh.geometry.dispose();
    mesh.material.dispose();
  });
});
