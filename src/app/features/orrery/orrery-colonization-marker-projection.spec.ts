import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { makeColonizationNetworkArc } from './orrery-colonization-network-controller';
import { projectColonizationMarker } from './orrery-colonization-markers';

describe('colonization marker projection', () => {
  it('hides back-side anchors and exposes them after globe rotation', () => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    mesh.updateMatrixWorld();
    expect(projectColonizationMarker({ latitude: 0, longitude: 180 }, 1, mesh, camera).visible)
      .toBe(false);
    mesh.rotation.y = Math.PI;
    mesh.updateMatrixWorld();
    expect(projectColonizationMarker({ latitude: 0, longitude: 180 }, 1, mesh, camera).visible)
      .toBe(true);
    mesh.geometry.dispose();
    mesh.material.dispose();
  });

  it('projects ordinary markers at the same position as their network endpoints', () => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    mesh.updateMatrixWorld();
    const arc = makeColonizationNetworkArc([25, 10], [50, 10], 1);
    const endpoint = new THREE.Vector3().fromBufferAttribute(arc.getAttribute('position'), 0)
      .applyMatrix4(mesh.matrixWorld).project(camera);
    const marker = projectColonizationMarker({ latitude: 10, longitude: 25 }, 1, mesh, camera);
    expect(marker.xPercent).toBeCloseTo((endpoint.x + 1) * 50, 5);
    expect(marker.yPercent).toBeCloseTo((1 - endpoint.y) * 50, 5);
    arc.dispose();
    mesh.geometry.dispose();
    mesh.material.dispose();
  });
});
