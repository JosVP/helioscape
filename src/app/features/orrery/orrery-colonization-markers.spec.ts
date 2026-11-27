import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import type { ColonizationPlanetDefinition, ColonizationState } from '@app/core/models';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import type { DataService } from '@app/core/services/data.service';
import type { GameStateService } from '@app/core/services/game-state.service';
import { OrreryColonizationMarkers, projectColonizationMarker } from './orrery-colonization-markers';
import { createOrreryPlanetCollections } from './orrery-runtime-state';

const source = marsJson as unknown as ColonizationPlanetDefinition;
const definition: ColonizationPlanetDefinition = { ...source,
  regions: [{ ...source.regions[0], center: { latitude: 0, longitude: 0 },
    projections: source.regions[0].projections.map((projection) => ({ ...projection,
      surfaceState: projection.phaseId === 'mars_phase_3_magnetic' ? 'future_coast'
        : projection.phaseId === 'mars_phase_4_water' ? 'coastal' : projection.surfaceState })) }] };

describe('orrery colonization markers', () => {
  it('keeps a marker registered and attached while the focused globe rotates', () => {
    const uiState = new ColonizationUiStateService();
    uiState.activate('mars');
    uiState.selectProjectionPhase('mars_phase_3_magnetic');
    const collections = createOrreryPlanetCollections();
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
    collections.planetMeshes.set('mars', mesh);
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    let selectedPlanetId = 'mars';
    const projector = new OrreryColonizationMarkers(
      { getColonizationPlanet: () => definition } as unknown as DataService,
      { colonization: () => makeColonizationState(), gameYear: () => 2033,
        planets: () => ({}),
        terraforming: () => ({ mars: { currentPhaseId: 'mars_phase_1_warming' } })
      } as unknown as GameStateService,
      uiState, collections, () => camera, () => selectedPlanetId,
    );

    mesh.updateMatrixWorld();
    projector.update();
    expect(projector.markerViews()).toHaveLength(1);
    expect(projector.markerViews()[0]?.projectionOverlay).toBe('future_coast');
    uiState.selectProjectionPhase('mars_phase_4_water');
    projector.update();
    expect(projector.markerViews()[0]?.projectionOverlay).toBe('coastal');
    const firstX = projector.markerViews()[0]?.xPercent;
    mesh.rotation.y = 0.35;
    mesh.updateMatrixWorld();
    projector.update();
    expect(projector.markerViews()).toHaveLength(1);
    expect(projector.markerViews()[0]?.xPercent).not.toBe(firstX);

    selectedPlanetId = 'venus';
    projector.update();
    expect(projector.markerViews()).toEqual([]);
  });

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
  });

  it('clears selection when mode or focused planet changes', () => {
    const uiState = new ColonizationUiStateService();
    uiState.activate('mars');
    uiState.selectRegion('mars', 'mars_elysium');
    uiState.activate('venus');
    expect(uiState.selectedRegionId()).toBeNull();
    uiState.selectRegion('venus', 'venus_ishtar_highlands');
    uiState.deactivate();
    expect(uiState.activePlanetId()).toBeNull();
    expect(uiState.selectedRegionId()).toBeNull();
  });

  it('updates and resets projection overlay selection', () => {
    const uiState = new ColonizationUiStateService();
    uiState.activate('mars');
    uiState.selectRegion('mars', 'mars_elysium');
    uiState.selectProjectionPhase('mars_phase_3_magnetic');
    expect(uiState.selectedProjectionPhaseId()).toBe('mars_phase_3_magnetic');
    uiState.selectRegion('mars', 'mars_arcadia');
    expect(uiState.selectedProjectionPhaseId()).toBeNull();
    uiState.selectProjectionPhase('mars_phase_4_water');
    uiState.syncProjectionPath('wild_venus');
    expect(uiState.selectedProjectionPhaseId()).toBeNull();
  });

  it('attaches Venus regional city IDs and highlights selections made by ID', () => {
    const uiState = new ColonizationUiStateService();
    uiState.activate('venus');
    uiState.selectSettlement('venus', 'transformed-city');
    const collections = createOrreryPlanetCollections();
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
    collections.planetMeshes.set('venus', mesh);
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const initial = makeColonizationState();
    const state: ColonizationState = { ...initial, venus: { ...initial.venus, settlements: {
      'transformed-city': { id: 'transformed-city', name: 'Our marine city', planetId: 'venus',
        regionId: source.regions[0].id, plannedRegionId: null, type: 'marine', foundedYear: 2033,
        population: 120_000, growthAnchorPopulation: 120_000, growthAnchorYear: 2033,
        developmentStage: 'established', completedDevelopmentInvestments: 1,
        investedMercuryResources: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
        isCapital: true, cloudSettlementState: 'submerged', transitionState: null },
    } } };
    const projector = new OrreryColonizationMarkers(
      { getColonizationPlanet: () => ({ ...definition, planetId: 'venus' }) } as unknown as DataService,
      { colonization: () => state, gameYear: () => 2033, terraforming: () => ({}),
        planets: () => ({}) } as unknown as GameStateService,
      uiState, collections, () => camera, () => 'venus');
    projector.update();
    expect(projector.markerViews()[0]).toMatchObject({ settlementId: 'transformed-city',
      selected: true, kind: 'marine-city', label: 'Our marine city' });
    projector.clear();
    mesh.geometry.dispose();
    mesh.material.dispose();
  });
});

function makeColonizationState(): ColonizationState {
  const base = { isUnlocked: true, unlockedByPolicyId: 'test', unlockedSettlementTypes: ['surface'] as const,
    availableSettlers: 0, earthSettlerReserve: 0, earthSettlerQueue: 0,
    earthSettlerTransits: [], settlements: {}, commitments: [], lastSimulatedYear: 2033,
    lastSettlerGrantYear: 2033, lastProjectionPhaseId: null, completedTransitionIds: [],
    cloudSettlementProjects: {}, historicalFacts: { firstMillion: null, centennials: {},
      firstSurfaceDescent: null, formerCapitalSettlementIds: [], capitalOvertaking: null } };
  return { mars: { ...base, planetId: 'mars' }, venus: { ...base, planetId: 'venus' } };
}
