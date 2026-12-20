import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { marsColonization as marsJson, preparedColonizationContracts,
  venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import marsPocMap from '../../../../public/data/ai/colonization/poc-geography/mars.json';
import venusPocMap from '../../../../public/data/ai/colonization/poc-geography/venus.json';
import sharedJson from '../../../../public/data/colonization/shared.json';
import type { ColonizationPlanetDefinition, ColonizationSharedData, ColonizationState } from '@app/core/models';
import { parsePocGeographyMap } from '@app/core/models/colonization-poc-geography.validation';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import type { DataService } from '@app/core/services/data.service';
import type { GameStateService } from '@app/core/services/game-state.service';
import { OrreryColonizationMarkers, projectColonizationMarker } from './orrery-colonization-markers';
import { OrreryColonizationSurfaceController } from './orrery-colonization-surface-controller';
import { createOrreryPlanetCollections } from './orrery-runtime-state';
import { createColonizationPlanetTestState, createOrdinarySettlementTestRecord }
  from '@app/core/testing/colonization-state-test-fixtures';
import { populationRegionSize } from '@app/core/systems/colonization/colonization-population-test-fixtures';
import { createInitialOuterResearchOutposts } from '@app/core/models/colonization-outpost-world';

const source = marsJson as unknown as ColonizationPlanetDefinition;
const sourceVenus = venusJson as unknown as ColonizationPlanetDefinition;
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
    let activeState = makeColonizationState();
    const projector = new OrreryColonizationMarkers(
      { getColonizationPlanet: () => definition,
        getColonizationShared: () => sharedJson as unknown as ColonizationSharedData,
        getColonizationPopulationTuning: () => preparedColonizationContracts.population,
        getColonizationEconomyTuning: () => preparedColonizationContracts.economy,
        getColonizationMockRegionSize: (planetId: 'mars' | 'venus', regionId: string) =>
          populationRegionSize(1, planetId, regionId),
        getColonizationPocGeography: () => parsePocGeographyMap(marsPocMap, source) } as unknown as DataService,
      { colonization: () => activeState, gameYear: () => 2033,
        planets: () => ({ mars: { waterCoveragePercent: 0 } }),
        europaState: () => ({ impacted: false }),
        terraforming: () => ({ mars: { currentPhaseId: 'mars_phase_1_warming' } })
      } as unknown as GameStateService,
      uiState, collections, () => camera, () => selectedPlanetId,
    );

    const anchor = marsPocMap.boundaries.find(boundary => boundary.regionId === 'mars_arcadia')?.interiorAnchor;
    if (!anchor) throw new Error('Missing Arcadia anchor');
    mesh.rotation.y = -THREE.MathUtils.degToRad(anchor[0]);
    mesh.updateMatrixWorld();
    projector.update();
    expect(projector.markerViews()).toHaveLength(1);
    expect(projector.markerViews()[0]?.projectionOverlay).toBe('future_coast');
    expect(projector.markerViews()[0]?.roleIcons).toEqual(['agriculture']);
    const stationaryViews = projector.markerViews();
    projector.update();
    expect(projector.markerViews()).toBe(stationaryViews);
    const focusedSettlement = createOrdinarySettlementTestRecord('mars', {
      id: 'existing-mars', name: 'Arcadia', regionId: 'mars_arcadia',
      foundedYear: 2030, population: 10_000, primaryFocus: 'mining',
    });
    activeState = { ...activeState, mars: { ...activeState.mars,
      settlements: { [focusedSettlement.id]: focusedSettlement } } };
    projector.update();
    expect(projector.markerViews()).not.toBe(stationaryViews);
    expect(projector.markerViews()[0]?.roleIcons).toEqual(['mining']);
    uiState.selectProjectionPhase('mars_phase_4_water');
    projector.update();
    expect(projector.markerViews()).not.toBe(stationaryViews);
    expect(projector.markerViews()[0]?.projectionOverlay).toBe('coastal');
    const firstX = projector.markerViews()[0]?.xPercent;
    mesh.rotation.y += 0.35;
    mesh.updateMatrixWorld();
    projector.update();
    expect(projector.markerViews()).toHaveLength(1);
    expect(projector.markerViews()[0]?.xPercent).not.toBe(firstX);

    collections.planetMeshes.delete('mars');
    projector.update();
    expect(projector.markerViews()).toEqual([]);
    collections.planetMeshes.set('mars', mesh);
    projector.update();
    expect(projector.markerViews()).toHaveLength(1);
    selectedPlanetId = 'venus';
    projector.update();
    expect(projector.markerViews()).toEqual([]);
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
    const surfaceUpdate = vi.spyOn(OrreryColonizationSurfaceController.prototype, 'update');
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
    const transformed = createOrdinarySettlementTestRecord('venus', {
      id: 'transformed-city', name: 'Our marine city', regionId: source.regions[0].id,
      environment: 'underwater', population: 120_000,
      secondaryFocus: { focus: 'city', activationPrimaryPopulation: 80_000,
        assignedPopulation: 40_000, splitRemainder: 0 },
    });
    const state: ColonizationState = { ...initial, venus: { ...initial.venus,
      settlements: { [transformed.id]: transformed } } };
    const projector = new OrreryColonizationMarkers(
      { getColonizationPlanet: () => ({ ...definition, planetId: 'venus' }),
        getColonizationShared: () => sharedJson as unknown as ColonizationSharedData,
        getColonizationContractDefinitions: () => preparedColonizationContracts,
        getColonizationPocGeography: () => parsePocGeographyMap(venusPocMap, sourceVenus) } as unknown as DataService,
      { colonization: () => state, gameYear: () => 2033, terraforming: () => ({}),
        planets: () => ({ venus: { waterCoveragePercent: 0 } }),
        europaState: () => ({ impacted: false }) } as unknown as GameStateService,
      uiState, collections, () => camera, () => 'venus');
    projector.update();
    expect(projector.markerViews()[0]).toMatchObject({ settlementId: 'transformed-city',
      selected: true, kind: 'marine-city', label: 'Our marine city',
      roleIcons: ['agriculture', 'city'] });
    expect(projector.markerViews()[0]?.ariaLabel).toContain('marine settlement');
    expect(projector.markerViews()[0]?.ariaLabel).toContain('Select settlement.');
    expect(surfaceUpdate).toHaveBeenLastCalledWith(expect.objectContaining({
      selectedRegionId: source.regions[0].id,
    }));
    uiState.selectPlannedRegion('venus', 'destination');
    projector.update();
    expect(surfaceUpdate).toHaveBeenLastCalledWith(expect.objectContaining({
      selectedRegionId: 'destination', selectedSettlementId: 'transformed-city',
    }));
    surfaceUpdate.mockRestore();
    projector.clear();
    mesh.geometry.dispose();
    mesh.material.dispose();
  });
});

function makeColonizationState(): ColonizationState {
  const marsSettlement = createOrdinarySettlementTestRecord('mars', {
    id: 'existing-mars', name: 'Arcadia', regionId: 'mars_arcadia',
    foundedYear: 2030, population: 10_000,
  });
  return {
    mars: createColonizationPlanetTestState('mars', {
      isUnlocked: true, unlockedByPolicyId: 'test', unlockedSettlementTypes: ['surface'],
      lastSimulatedYear: 2033,
      settlements: { [marsSettlement.id]: marsSettlement },
    }),
    venus: createColonizationPlanetTestState('venus', {
      isUnlocked: true, unlockedByPolicyId: 'test', unlockedSettlementTypes: ['surface'],
      lastSimulatedYear: 2033,
    }),
    earthSettlerPool: { availableSettlers: 0, allocations: [],
      firstUnlockYear: null, lastGrantYear: null },
    annualResourceLedger: null,
    outerWorldResearchOutposts: createInitialOuterResearchOutposts(),
  };
}
