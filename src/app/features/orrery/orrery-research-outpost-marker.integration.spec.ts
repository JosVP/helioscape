import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { marsColonization, preparedColonizationContracts, venusColonization }
  from '@app/core/testing/colonization-test-data';
import marsPocMap from '../../../../public/data/ai/colonization/poc-geography/mars.json';
import sharedJson from '../../../../public/data/colonization/shared.json';
import type { ColonizationPlanetDefinition, ColonizationSharedData, ColonizationState } from '@app/core/models';
import type { ResearchOutpostRecord } from '@app/core/models/colonization-site.model';
import { parsePocGeographyMap } from '@app/core/models/colonization-poc-geography.validation';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import type { DataService } from '@app/core/services/data.service';
import type { GameStateService } from '@app/core/services/game-state.service';
import { createColonizationPlanetTestState } from '@app/core/testing/colonization-state-test-fixtures';
import { createInitialOuterResearchOutposts } from '@app/core/models/colonization-outpost-world';
import { createInitialColonization } from '@app/core/services/game-state/colonization-state.reducer';
import { OrreryColonizationMarkers } from './orrery-colonization-markers';
import { projectColonizationMarker } from './orrery-colonization-marker-projection';
import { createOrreryPlanetCollections } from './orrery-runtime-state';
import { PLANET_ORBITS } from './orrery-scene.config';

describe('research outpost marker adapter', () => {
  it('projects the saved outpost at its authored geographic coordinates', () => {
    const definition = marsColonization as unknown as ColonizationPlanetDefinition;
    const site = preparedColonizationContracts.outpostSites?.find(item => item.planetId === 'mars')?.sites[0];
    if (!site) throw new Error('Missing prepared Mars research outpost');
    const outpost: ResearchOutpostRecord = {
      kind: 'outpost', id: 'arcadia-outpost', name: site.displayName, planetId: 'mars',
      population: 100, progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
      siteId: site.definition.id, establishedYear: 2100,
      findings: site.findings.map(finding => ({
        id: finding.id, cultureEventId: finding.cultureEventId,
        dueYear: 2100 + finding.yearsAfterCommissioning, completedYear: null,
      })),
    };
    const initial = {
      mars: createColonizationPlanetTestState('mars', {
        isUnlocked: true, unlockedByPolicyId: 'test', unlockedSettlementTypes: ['surface'],
        researchOutposts: { [outpost.id]: outpost },
      }),
      venus: createColonizationPlanetTestState('venus'),
      earthSettlerPool: { availableSettlers: 0, allocations: [], firstUnlockYear: null, lastGrantYear: null },
      annualResourceLedger: null,
      outerWorldResearchOutposts: createInitialOuterResearchOutposts(),
    } satisfies ColonizationState;
    const ui = new ColonizationUiStateService();
    ui.activate('mars');
    ui.selectSettlement('mars', outpost.id);
    const collections = createOrreryPlanetCollections();
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
    mesh.rotation.y = -THREE.MathUtils.degToRad(site.position.longitudeDegrees);
    mesh.updateMatrixWorld();
    collections.planetMeshes.set('mars', mesh);
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const marsOrbit = PLANET_ORBITS['mars'];
    if (!marsOrbit) throw new Error('Missing Mars Orrery configuration');
    const projector = new OrreryColonizationMarkers(
      { getColonizationPlanet: () => definition,
        getColonizationShared: () => sharedJson as unknown as ColonizationSharedData,
        getColonizationPocGeography: () => parsePocGeographyMap(marsPocMap, definition),
        getColonizationContractDefinitions: () => preparedColonizationContracts,
      } as unknown as DataService,
      { colonization: () => initial, gameYear: () => 2100, planets: () => ({ mars: { waterCoveragePercent: 0 } }),
        europaState: () => ({ impacted: false }),
        terraforming: () => ({}) } as unknown as GameStateService,
      ui, collections, () => camera, () => 'mars',
    );

    projector.update();
    const expected = projectColonizationMarker({
      latitude: site.position.latitudeDegrees, longitude: site.position.longitudeDegrees,
    }, marsOrbit.visualRadius, mesh, camera);
    expect(projector.markerViews()).toContainEqual(expect.objectContaining({
      kind: 'research-outpost', settlementId: outpost.id, selected: true, label: outpost.name,
      xPercent: expected.xPercent, yPercent: expected.yPercent,
    }));
    projector.clear();
    mesh.geometry.dispose();
    mesh.material.dispose();
  });

  it.each(['jupiter', 'saturn', 'uranus', 'neptune'] as const)(
    'projects and selects the %s point of interest without opening Mars or Venus colony state',
    planetId => {
      const catalog = preparedColonizationContracts.outpostSites?.find(item => item.planetId === planetId);
      const site = catalog?.sites[0];
      if (!catalog || !site) throw new Error(`Missing prepared ${planetId} outpost POC fixture`);
      const outpost: ResearchOutpostRecord = {
        kind: 'outpost', id: `${planetId}-relay`, name: site.displayName, planetId,
        population: 100, siteId: site.definition.id, establishedYear: 2100,
        findings: site.findings.map(finding => ({
          id: finding.id, cultureEventId: finding.cultureEventId,
          dueYear: 2100 + finding.yearsAfterCommissioning, completedYear: null,
        })),
        progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
      };
      const definitions = [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[];
      const initial = createInitialColonization(definitions, 2100);
      const state: ColonizationState = { ...initial, outerWorldResearchOutposts: {
        ...initial.outerWorldResearchOutposts,
        [planetId]: { ...initial.outerWorldResearchOutposts[planetId],
          researchOutposts: { [outpost.id]: outpost } },
      } };
      const ui = new ColonizationUiStateService();
      ui.activate('mars');
      ui.selectSettlement('mars', 'stale-settlement');
      ui.selectOuterResearchOutpost(planetId, outpost.id);
      const collections = createOrreryPlanetCollections();
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
      mesh.rotation.y = -THREE.MathUtils.degToRad(site.position.longitudeDegrees);
      mesh.updateMatrixWorld();
      collections.planetMeshes.set(planetId, mesh);
      const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
      camera.position.set(0, 0, 5);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      const projector = new OrreryColonizationMarkers(
        { getColonizationShared: () => sharedJson as unknown as ColonizationSharedData,
          getColonizationContractDefinitions: () => preparedColonizationContracts } as unknown as DataService,
        { colonization: () => state, gameYear: () => 2100, planets: () => ({}),
          europaState: () => ({ impacted: false }),
          terraforming: () => ({}) } as unknown as GameStateService,
        ui, collections, () => camera, () => planetId,
      );

      projector.update();
      expect(projector.markerViews()).toContainEqual(expect.objectContaining({
        kind: 'research-outpost',
        planetId,
        settlementId: outpost.id,
        selected: true,
        sourcePurpose: 'poc',
        sourceNotice: catalog.notice,
      }));
      expect(ui.selectedSettlementId()).toBeNull();
      expect(ui.selectedOuterOutpostPlanetId()).toBe(planetId);
      projector.clear();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  );
});
