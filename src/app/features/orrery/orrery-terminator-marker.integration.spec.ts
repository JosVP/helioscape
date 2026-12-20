import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import venusMap from '../../../../public/data/ai/colonization/poc-geography/venus.json';
import sharedJson from '../../../../public/data/colonization/shared.json';
import { marsColonization, venusColonization } from '@app/core/testing/colonization-test-data';
import type { ColonizationPlanetDefinition, ColonizationSharedData } from '@app/core/models';
import { parsePocGeographyMap } from '@app/core/models/colonization-poc-geography.validation';
import { createInitialColonization } from '@app/core/services/game-state/colonization-state.reducer';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import type { DataService } from '@app/core/services/data.service';
import type { GameStateService } from '@app/core/services/game-state.service';
import { createTerminatorCityTestRecord } from '@app/core/testing/colonization-state-test-fixtures';
import { OrreryColonizationMarkers } from './orrery-colonization-markers';
import { sameMarkers } from './orrery-colonization-marker-equality';
import { createOrreryPlanetCollections } from './orrery-runtime-state';
import type { ColonizationMarkerView } from './orrery-colonization-marker.model';

describe('orrery special marker continuity', () => {
  it('shows a Terminator city when there are no cloud settlements', () => {
    const definitions = [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[];
    const venus = definitions[1];
    const geography = parsePocGeographyMap(venusMap, venus);
    const initial = createInitialColonization(definitions, 2033);
    const city = createTerminatorCityTestRecord({ id: 'terminator', commissionedYear: 2033 });
    const state = { ...initial, venus: { ...initial.venus, terminatorCities: { [city.id]: city } } };
    const ui = new ColonizationUiStateService();
    ui.activate('venus');
    ui.selectSettlement('venus', city.id);
    const collections = createOrreryPlanetCollections();
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
    collections.planetMeshes.set('venus', mesh);
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0, -5);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const projector = new OrreryColonizationMarkers(
      { getColonizationPlanet: () => venus,
        getColonizationShared: () => sharedJson as unknown as ColonizationSharedData,
        getColonizationPocGeography: () => geography } as unknown as DataService,
      { colonization: () => state, gameYear: () => 2033, terraforming: () => ({}),
        planets: () => ({ venus: { waterCoveragePercent: 0 } }),
        europaState: () => ({ impacted: false }) } as unknown as GameStateService,
      ui, collections, () => camera, () => 'venus');

    projector.update();
    expect(projector.markerViews()).toContainEqual(expect.objectContaining({
      kind: 'terminator-city', settlementId: city.id, selected: true,
    }));
    projector.clear();
    mesh.geometry.dispose();
    mesh.material.dispose();
  });

  it('updates outpost markers when the selected planet changes', () => {
    const marker: ColonizationMarkerView = {
      kind: 'research-outpost', planetId: 'jupiter', settlementId: 'station',
      regionId: null, label: 'Station', ariaLabel: 'Station', xPercent: 50, yPercent: 50,
      selected: false, populationScale: 1, stage: null, roleIcons: [], projectionOverlay: null,
    };
    expect(sameMarkers([marker], [{ ...marker, planetId: 'saturn' }])).toBe(false);
  });
});
