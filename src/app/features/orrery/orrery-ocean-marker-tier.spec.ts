import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import marsGeography from '../../../../public/data/ai/colonization/poc-geography/mars.json';
import shared from '../../../../public/data/colonization/shared.json';
import { marsColonization, preparedColonizationContracts } from '@app/core/testing/colonization-test-data';
import {
  createColonizationPlanetTestState, createOrdinarySettlementTestRecord,
} from '@app/core/testing/colonization-state-test-fixtures';
import { createInitialOuterResearchOutposts } from '@app/core/models/colonization-outpost-world';
import type { ColonizationPlanetDefinition, ColonizationSharedData, ColonizationState } from '@app/core/models';
import { parsePocGeographyMap } from '@app/core/models/colonization-poc-geography.validation';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import type { DataService } from '@app/core/services/data.service';
import type { GameStateService } from '@app/core/services/game-state.service';
import { populationRegionSize } from '@app/core/systems/colonization/colonization-population-test-fixtures';
import { OrreryColonizationMarkers } from './orrery-colonization-markers';
import { createOrreryPlanetCollections } from './orrery-runtime-state';

describe('ocean-aware orrery marker tiers', () => {
  it('updates the displayed tier when ocean coverage changes the region habitability', () => {
    const definition = marsColonization as unknown as ColonizationPlanetDefinition;
    const geography = parsePocGeographyMap({
      ...marsGeography,
      oceanHeightBands: { ...marsGeography.oceanHeightBands, mars_arcadia: 4 },
      oceanTraitAlternatives: { ...marsGeography.oceanTraitAlternatives, overrides: [{
        regionId: 'mars_arcadia', phaseId: 'mars_phase_1_warming',
        dry: { fertilityStars: 2, habitabilityStars: 1 },
        submerged: { fertilityStars: 2, habitabilityStars: 5 },
      }] },
    }, definition);
    const settlement = createOrdinarySettlementTestRecord('mars', {
      id: 'arcadia', name: 'Arcadia', regionId: 'mars_arcadia', population: 300_000,
    });
    const state: ColonizationState = {
      mars: createColonizationPlanetTestState('mars', {
        isUnlocked: true, unlockedByPolicyId: 'test', unlockedSettlementTypes: ['surface'],
        settlements: { [settlement.id]: settlement },
      }),
      venus: createColonizationPlanetTestState('venus'),
      earthSettlerPool: { availableSettlers: 0, allocations: [], firstUnlockYear: null, lastGrantYear: null },
      annualResourceLedger: null,
      outerWorldResearchOutposts: createInitialOuterResearchOutposts(),
    };
    const uiState = new ColonizationUiStateService();
    uiState.activate('mars');
    const collections = createOrreryPlanetCollections();
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
    collections.planetMeshes.set('mars', mesh);
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const anchor = geography.boundaries.find(item => item.regionId === settlement.regionId)?.interiorAnchor;
    if (!anchor) throw new Error('Missing Arcadia anchor');
    mesh.rotation.y = -THREE.MathUtils.degToRad(anchor[0]);
    mesh.updateMatrixWorld();
    let coverage = 0;
    const markers = new OrreryColonizationMarkers(
      { getColonizationPlanet: () => definition, getColonizationPocGeography: () => geography,
        getColonizationShared: () => shared as unknown as ColonizationSharedData,
        getColonizationPopulationTuning: () => preparedColonizationContracts.population,
        getColonizationEconomyTuning: () => preparedColonizationContracts.economy,
        getColonizationMockRegionSize: (planetId: 'mars' | 'venus', regionId: string) =>
          populationRegionSize(1, planetId, regionId) } as unknown as DataService,
      { colonization: () => state, gameYear: () => 2033,
        planets: () => ({ mars: { waterCoveragePercent: coverage } }),
        europaState: () => ({ impacted: false }),
        terraforming: () => ({ mars: { currentPhaseId: 'mars_phase_1_warming', activeChoiceIds: [] } }),
      } as unknown as GameStateService,
      uiState, collections, () => camera, () => 'mars',
    );
    try {
      markers.update();
      expect(markers.markerViews()).toHaveLength(1);
      expect(markers.markerViews()[0]?.stage).toBe('developed');
      coverage = 50;
      markers.update();
      expect(markers.markerViews()[0]?.stage).toBe('pioneer');
      coverage = 0;
      markers.update();
      expect(markers.markerViews()[0]?.stage).toBe('developed');
    } finally {
      markers.clear();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  });
});
