// @vitest-environment jsdom

import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { EventBusService } from '@app/core/services/event-bus.service';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { createOrreryPlanetCollections } from './orrery-runtime-state';
import { OrreryInteractionController } from './orrery-interaction-controller';
import { buildOrreryRegionMask } from './orrery-region-mask-builder';
import { resolveOrreryRegionFromPointer } from './orrery-pointer';

describe('OrreryInteractionController', () => {
  it('ignores canvas clicks while a body panel is open', () => {
    const canvas = document.createElement('canvas');
    const camera = new THREE.PerspectiveCamera();
    const eventBus = new EventBusService();
    const selected = vi.fn<(id: string) => void>();
    eventBus.planetSelected$.subscribe(selected);
    const controller = new OrreryInteractionController(
      () => canvas,
      () => camera,
      createOrreryPlanetCollections(),
      eventBus,
      () => 'phobos',
    );

    controller.handleClick(new MouseEvent('click'));

    expect(selected).not.toHaveBeenCalled();
  });

  it('blocks planet interaction while Sun focus is active', () => {
    const canvas = document.createElement('canvas');
    const camera = new THREE.PerspectiveCamera();
    const eventBus = new EventBusService();
    const selected = vi.fn<(id: string) => void>();
    eventBus.planetSelected$.subscribe(selected);
    const controller = new OrreryInteractionController(
      () => canvas,
      () => camera,
      createOrreryPlanetCollections(),
      eventBus,
      () => null,
      () => true,
    );

    controller.handleClick(new MouseEvent('click'));

    expect(selected).not.toHaveBeenCalled();
  });

  it('selects and hovers regions using the focused globe mask', () => {
    const canvas = document.createElement('canvas');
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 20, 100, 100));
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const collections = createOrreryPlanetCollections();
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.MeshBasicMaterial());
    mesh.userData['planetId'] = 'mars';
    mesh.updateMatrixWorld();
    collections.planetMeshes.set('mars', mesh);
    collections.raycastTargets.push(mesh);
    const mask = buildOrreryRegionMask('mars-poc', [{
      id: 'mars_arcadia',
      geometry: { type: 'Polygon', coordinates: [[
        [-20, -20], [20, -20], [20, 20], [-20, 20], [-20, -20],
      ]] },
    }], { width: 64, height: 32 });
    const selected = vi.fn<(planetId: string, regionId: string) => void>();
    const hovered = vi.fn<(planetId: string, regionId: string | null) => void>();
    expect(resolveOrreryRegionFromPointer(new MouseEvent('click', {
      clientX: 60, clientY: 70,
    }), { canvas, camera, raycaster: new THREE.Raycaster(), pointer: new THREE.Vector2(),
      planetMesh: mesh, regionMask: mask, targets: [mesh] })).toBe('mars_arcadia');
    const controller = new OrreryInteractionController(
      () => canvas,
      () => camera,
      collections,
      new EventBusService(),
      () => 'mars',
      () => false,
      () => 'mars',
      task => task(),
      () => mask,
      selected,
      hovered,
    );
    const click = new MouseEvent('click', { clientX: 60, clientY: 70 });
    controller.handleClick(click);
    controller.handlePointerMove(new MouseEvent('pointermove', {
      clientX: 60, clientY: 70,
    }) as PointerEvent);
    controller.handlePointerLeave();

    expect(selected).toHaveBeenCalledWith('mars', 'mars_arcadia');
    expect(hovered).toHaveBeenCalledWith('mars', 'mars_arcadia');
    expect(hovered).toHaveBeenLastCalledWith('mars', null);

    const moon = new THREE.Mesh(new THREE.SphereGeometry(0.5), new THREE.MeshBasicMaterial());
    moon.position.set(0.1, 0, 2);
    moon.updateMatrixWorld();
    const scene = new THREE.Scene();
    scene.add(mesh, moon);
    scene.updateMatrixWorld();
    expect(resolveOrreryRegionFromPointer(click, { canvas, camera, raycaster: new THREE.Raycaster(),
      pointer: new THREE.Vector2(), planetMesh: mesh, regionMask: mask, targets: [mesh, moon] }))
      .toBeNull();
    selected.mockClear();
    controller.handleClick(click);
    expect(selected).not.toHaveBeenCalled();
    moon.visible = false;
    controller.handleClick(click);
    expect(selected).toHaveBeenCalledWith('mars', 'mars_arcadia');
    selected.mockClear();
    moon.visible = true;
    moon.material.visible = false;
    controller.handleClick(click);
    expect(selected).toHaveBeenCalledWith('mars', 'mars_arcadia');
    moon.geometry.dispose();
    moon.material.dispose();
    mesh.geometry.dispose();
    mesh.material.dispose();
  });

  it('keeps the selected cloud settlement when a globe region sets its destination', () => {
    const canvas = document.createElement('canvas');
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 20, 100, 100));
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0, 5);
    camera.updateMatrixWorld();
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.MeshBasicMaterial());
    mesh.updateMatrixWorld();
    const collections = createOrreryPlanetCollections();
    collections.planetMeshes.set('venus', mesh);
    const mask = buildOrreryRegionMask('venus', [{
      id: 'destination', geometry: { type: 'Polygon', coordinates: [[
        [-20, -20], [20, -20], [20, 20], [-20, 20], [-20, -20],
      ]] },
    }], { width: 64, height: 32 });
    const ui = new ColonizationUiStateService();
    ui.activate('venus');
    ui.selectSettlement('venus', 'cloud');
    const controller = new OrreryInteractionController(() => canvas, () => camera,
      collections, new EventBusService(), () => 'venus', () => false, () => 'venus',
      task => task(), () => mask, (planet, region) => ui.selectGlobeRegion(planet, region));

    controller.handleClick(new MouseEvent('click', { clientX: 60, clientY: 70 }));
    expect(ui.selectedSettlementId()).toBe('cloud');
    expect(ui.selectedRegionId()).toBe('destination');
    mesh.geometry.dispose();
    mesh.material.dispose();
  });
});
