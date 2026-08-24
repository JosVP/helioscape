// @vitest-environment jsdom

import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { EventBusService } from '@app/core/services/event-bus.service';
import { createOrreryPlanetCollections } from './orrery-runtime-state';
import { OrreryInteractionController } from './orrery-interaction-controller';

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
});
