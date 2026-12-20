import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import marsMap from '../../../../public/data/ai/colonization/poc-geography/mars.json';
import planets from '../../../../public/data/planets.json';
import type { PlanetData } from '@app/core/models';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { SettingsService } from '@app/core/services/settings.service';
import { OrrerySuggestionInteractionController } from './orrery-suggestion-interaction-controller';
import { createOrreryPlanetCollections } from './orrery-runtime-state';

describe('suggestion interaction wiring', () => {
  it('uses the POC anchor only for active explicit intents and disconnects on destroy', () => {
    TestBed.resetTestingModule();
    const reduced = signal(true);
    TestBed.configureTestingModule({ providers: [
      { provide: DataService, useValue: { getColonizationPocGeography: () => marsMap } },
      { provide: SettingsService, useValue: { reducedMotion: reduced } },
    ] });
    const ui = TestBed.inject(ColonizationUiStateService), collections = createOrreryPlanetCollections();
    const planet = (planets as unknown as PlanetData[]).find(item => item.id === 'mars');
    if (!planet) throw new Error('Missing Mars');
    const mesh = new THREE.Mesh();
    mesh.rotation.set(THREE.MathUtils.degToRad(planet.visual.axialTiltDegrees ?? 0), 1.2, 0);
    collections.planetMeshes.set('mars', mesh);
    collections.planetData.set('mars', planet);
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(0, 0, 10);
    camera.lookAt(0, 0, 0);
    let focused = 'mars', hidden = false;
    const interaction = TestBed.runInInjectionContext(() => new OrrerySuggestionInteractionController(
      () => document.createElement('canvas'), () => camera, collections, TestBed.inject(EventBusService),
      () => focused, () => hidden, () => ui.activePlanetId()));
    const spy = vi.spyOn(interaction.planetRotation, 'aimAt');
    const regionId = marsMap.recommendations[0].regionId;
    ui.activate('mars');
    ui.selectRegion('mars', regionId);
    expect(spy).not.toHaveBeenCalled();
    ui.selectSuggestion('mars', regionId);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0]).toBe('mars');
    expect(spy.mock.calls[0][2]).toBeCloseTo(1.2);
    expect(spy.mock.calls[0][6]).toBe(true);
    focused = 'venus';
    ui.selectSuggestion('mars', regionId);
    focused = 'mars';
    hidden = true;
    ui.selectSuggestion('mars', regionId);
    hidden = false;
    ui.selectSuggestion('mars', 'missing');
    interaction.planetRotation.beginDrag(1, 0, 0);
    ui.selectSuggestion('mars', regionId);
    expect(spy).toHaveBeenCalledTimes(1);
    interaction.planetRotation.endDrag(1);
    reduced.set(false);
    ui.selectSuggestion('mars', regionId);
    expect(spy.mock.calls[1][6]).toBe(false);
    TestBed.resetTestingModule();
    ui.selectSuggestion('mars', regionId);
    expect(spy).toHaveBeenCalledTimes(2);
  });
});
