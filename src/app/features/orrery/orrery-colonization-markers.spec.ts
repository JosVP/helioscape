import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import marsJson from '../../../../public/data/colonization/mars.json';
import type { ColonizationPlanetDefinition, ColonizationState } from '@app/core/models';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import type { DataService } from '@app/core/services/data.service';
import type { GameStateService } from '@app/core/services/game-state.service';
import type { ColonizationProjectionService } from '@app/core/systems/colonization-projection.service';
import { OrreryColonizationMarkers } from './orrery-colonization-markers';
import { createOrreryPlanetCollections } from './orrery-runtime-state';

const source = marsJson as unknown as ColonizationPlanetDefinition;
const definition: ColonizationPlanetDefinition = { ...source,
  regions: [{ ...source.regions[0], center: { latitude: 0, longitude: 0 } }] };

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
      { colonization: () => makeColonizationState() } as unknown as GameStateService,
      uiState, { lookup: (_planetId: string, _regionId: string, phaseId: string) => ({
        status: 'available', phaseId, phaseLabel: 'Projection', pathVariant: 'default',
        isProjected: true, projection: { ...definition.regions[0].projections[2],
          surfaceState: phaseId === 'mars_phase_4_water' ? 'coastal' : 'future_coast' } })
      } as unknown as ColonizationProjectionService,
      collections, () => camera, () => selectedPlanetId,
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
});

function makeColonizationState(): ColonizationState {
  const base = { isUnlocked: true, unlockedByPolicyId: 'test', unlockedSettlementTypes: ['surface'] as const,
    availableSettlers: 0, settlements: {}, commitments: [], lastSimulatedYear: 2033,
    lastSettlerGrantYear: 2033, lastProjectionPhaseId: null, completedTransitionIds: [] };
  return { mars: { ...base, planetId: 'mars' }, venus: { ...base, planetId: 'venus' } };
}
