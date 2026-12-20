import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import sharedJson from '../../../../public/data/colonization/shared.json';
import type { ColonizationPlanetDefinition, PlanetColonizationState,
  ColonizationSharedData, OrdinarySettlementRecord, SettlementDevelopmentStage,
  RegionalOrCloudSettlementRecord } from '@app/core/models';
import { OrreryColonizationSurfaceController } from './orrery-colonization-surface-controller';
import type { ColonizationSurfaceFrame,
  ColonizationSurfacePalette } from './orrery-colonization-surface.model';
import { createOrreryPlanetCollections } from './orrery-runtime-state';
import { createColonizationPlanetTestState } from '@app/core/testing/colonization-state-test-fixtures';
import type { PlanetSurfaceMaterial } from '@app/shared/rendering/planet-surface.types';
const definition = marsJson as unknown as ColonizationPlanetDefinition;
const venusDefinition = venusJson as unknown as ColonizationPlanetDefinition;
const palette: ColonizationSurfacePalette = { urban: '#aaa', fields: '#7a7',
  infrastructure: '#ccc', transport: '#ddd', protectedEdge: '#4a7', lights: '#fd7',
  candidateContour: '#888', selectedContour: '#fa0', boundaryWidthPixels: 1.5 };

describe('orrery colonization surface controller', () => {
  it('keeps global lights enabled and composites local lights without additive overlap', () => {
    const collections = createOrreryPlanetCollections();
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
    const material = new THREE.ShaderMaterial({ uniforms: {
      uHasCityLightsTexture: { value: true },
      uSunDirection: { value: new THREE.Vector3(1, 0, 0) },
      uLightingEnabled: { value: true },
      uTerminatorSoftness: { value: 0.1 },
      uLightingOverride: { value: -1 },
    } }) as PlanetSurfaceMaterial;
    collections.planetMeshes.set('mars', mesh);
    collections.planetMaterials.set('mars', material);
    const controller = new OrreryColonizationSurfaceController(collections);
    controller.configurePalette(palette);
    controller.update(frame(stateWith(settlement('pioneer')), { activeModePlanetId: null }));
    expect(material.uniforms.uHasCityLightsTexture.value).toBe(true);
    const group = mesh.getObjectByName('colonization-surface-settlement-a');
    const points = group?.children.find(child => child instanceof THREE.Points);
    if (!(points instanceof THREE.Points) || !(points.material instanceof THREE.PointsMaterial)) {
      throw new Error('Expected settlement lights');
    }
    expect(points.material.blending).toBe(THREE.CustomBlending);
    expect(points.material.blendEquation).toBe(THREE.MaxEquation);
    expect(points.material.premultipliedAlpha).toBe(true);
    controller.update(frame(stateWith(), { activeModePlanetId: null }));
    expect(material.uniforms.uHasCityLightsTexture.value).toBe(true);
    controller.clear();
    material.dispose();
    mesh.geometry.dispose();
    mesh.material.dispose();
  });
  it('adds, updates, removes, and disposes a settlement footprint', () => {
    const { controller, mesh } = setup();
    controller.update(frame(stateWith(settlement('pioneer'))));
    expect(controller.inspect().settlementIds).toEqual(['settlement-a']);
    const geometry = firstOwnedGeometry(mesh);
    const dispose = vi.spyOn(geometry, 'dispose');
    controller.update(frame(stateWith(settlement('established'))));
    expect(dispose).toHaveBeenCalledOnce();
    const updatedGeometry = firstOwnedGeometry(mesh);
    const updatedDispose = vi.spyOn(updatedGeometry, 'dispose');
    controller.update(frame(stateWith()));
    expect(updatedDispose).toHaveBeenCalledOnce();
    expect(controller.inspect().settlementIds).toEqual([]);
  });
  it('does not draw fallback candidate circles without geography', () => {
    const { controller, mesh } = setup();
    controller.update(frame(stateWith(), { selectedRegionId: 'mars_elysium' }));
    expect(mesh.getObjectByName('colonization-selected-contour-mars_elysium')).toBeUndefined();
    expect(mesh.children).toHaveLength(0);
    controller.update(frame(stateWith(), { activeModePlanetId: null }));
    expect(mesh.children).toHaveLength(0);
  });
  it('cleans resources on planet switch and returns to stable counts across cycles', () => {
    const { controller, mesh, collections } = setup();
    const active = frame(stateWith(settlement('developed')));
    controller.update(active);
    const baseline = controller.inspect();
    const replacement = new THREE.Mesh(new THREE.SphereGeometry(0.55), new THREE.MeshBasicMaterial());
    collections.planetMeshes.set('mars', replacement);
    controller.update(active);
    expect(mesh.getObjectByName('colonization-surface-settlement-a')).toBeUndefined();
    expect(replacement.getObjectByName('colonization-surface-settlement-a')).toBeDefined();
    controller.update(frame(null, { focusedPlanetId: 'venus', activeModePlanetId: 'venus',
      definition: null }));
    expect(controller.inspect()).toEqual({ settlementIds: [],
      geometries: 0, materials: 0 });
    controller.update(active);
    expect(controller.inspect()).toEqual(baseline);
    for (let cycle = 0; cycle < 3; cycle += 1) {
      controller.update({ ...active, activeModePlanetId: null });
      expect(controller.inspect().settlementIds).toEqual(['settlement-a']);
      controller.update({ ...active, activeModePlanetId: 'mars' });
      expect(controller.inspect()).toEqual(baseline);
    }
    controller.clear();
    expect(controller.inspect().geometries).toBe(0);
    replacement.geometry.dispose();
    replacement.material.dispose();
  });
  it('rebuilds authored character layers when the terraforming phase changes', () => {
    const { controller, mesh } = setup();
    const utopia = settlement('developed', 'mars_utopia');
    controller.update(frame(stateWith(utopia), { currentPhaseId: 'mars_phase_1_warming' }));
    const oldGeometry = firstOwnedGeometry(mesh);
    const dispose = vi.spyOn(oldGeometry, 'dispose');
    controller.update(frame(stateWith(utopia), { currentPhaseId: 'mars_phase_4_water' }));
    expect(dispose).toHaveBeenCalledOnce();
    expect(controller.inspect().settlementIds).toEqual(['settlement-a']);
  });
  it('reuses the same surface engine for Venus and disposes it across repeated views', () => {
    const { controller } = setup();
    const base = settlement('developed');
    const venusCity: RegionalOrCloudSettlementRecord = { ...base, planetId: 'venus',
      regionId: 'venus_ishtar_highlands', name: 'Aphrodite' };
    const venusState: PlanetColonizationState = { ...stateWith(), planetId: 'venus',
      settlements: { [venusCity.id]: venusCity } };
    const venusFrame = frame(venusState, { focusedPlanetId: 'venus', activeModePlanetId: 'venus',
      currentPhaseId: 'venus_phase_3_wild', definition: venusDefinition });
    controller.update(venusFrame);
    const baseline = controller.inspect();
    expect(baseline.settlementIds).toEqual(['settlement-a']);
    for (let cycle = 0; cycle < 3; cycle += 1) {
      controller.update(frame(null));
      expect(controller.inspect().geometries).toBe(0);
      controller.update(venusFrame);
      expect(controller.inspect()).toEqual(baseline);
    }
  });
  it('renders marine settlement lights without land footprints and rebuilds on conversion', () => {
    const collections = createOrreryPlanetCollections();
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
    collections.planetMeshes.set('venus', mesh);
    const surfaceController = new OrreryColonizationSurfaceController(collections);
    surfaceController.configurePalette(palette);
    const city = { ...settlement('developed'), planetId: 'venus' as const,
      regionId: 'venus_ishtar_highlands' };
    const state = { ...stateWith(), planetId: 'venus' as const, settlements: { [city.id]: city } };
    const venusFrame = frame(state, { focusedPlanetId: 'venus', activeModePlanetId: 'venus',
      definition: venusDefinition });
    surfaceController.update(venusFrame);
    const oldGeometry = firstOwnedGeometry(mesh);
    const disposed = vi.spyOn(oldGeometry, 'dispose');
    surfaceController.update({ ...venusFrame, state: { ...state,
      settlements: { [city.id]: { ...city, environment: 'underwater' } } } });
    expect(disposed).toHaveBeenCalledOnce();
    const group = mesh.getObjectByName('colonization-surface-settlement-a');
    expect(group?.children.some(child => child instanceof THREE.Points)).toBe(true);
    expect(group?.children.some(child => child instanceof THREE.Mesh)).toBe(false);
    surfaceController.clear();
    mesh.geometry.dispose();
    mesh.material.dispose();
  });
});
function setup(): { controller: OrreryColonizationSurfaceController; mesh: THREE.Mesh;
  collections: ReturnType<typeof createOrreryPlanetCollections> } {
  const collections = createOrreryPlanetCollections();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.55), new THREE.MeshBasicMaterial());
  collections.planetMeshes.set('mars', mesh);
  collections.planetMeshes.set('venus', new THREE.Mesh(
    new THREE.SphereGeometry(0.58), new THREE.MeshBasicMaterial()));
  const controller = new OrreryColonizationSurfaceController(collections);
  controller.configurePalette(palette);
  return { controller, mesh, collections };
}
function frame(state: PlanetColonizationState | null,
  changes: Partial<ColonizationSurfaceFrame> = {}): ColonizationSurfaceFrame {
  return { focusedPlanetId: 'mars', activeModePlanetId: 'mars', selectedRegionId: null,
    selectedSettlementId: null, hoveredRegionId: null, suggestionsDismissed: false,
    currentPhaseId: 'mars_phase_4_water', terraforming: undefined, gameYear: 2050,
    definition, state, developmentStages: (sharedJson as unknown as ColonizationSharedData).developmentStages,
    geography: null, atmosphericSites: null, ...changes };
}
function stateWith(...settlements: RegionalOrCloudSettlementRecord[]): PlanetColonizationState {
  return { ...createColonizationPlanetTestState('mars'), isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: ['surface'],
    earthSettlerTransits: [],
    settlements: Object.fromEntries(settlements.map((item) => [item.id, item])), commitments: [],
    lastSimulatedYear: 2050, lastProjectionPhaseId: null,
    completedTransitionIds: [], cloudSettlementProjects: {}, historicalFacts: {
      firstMillion: null, centennials: {}, firstSurfaceDescent: null,
      formerCapitalSettlementIds: [], capitalOvertaking: null } };
}
function settlement(stage: SettlementDevelopmentStage, regionId = 'mars_elysium'): OrdinarySettlementRecord {
  const population = stage === 'pioneer' ? 50_000 : stage === 'established' ? 100_000
    : stage === 'developed' ? 500_000 : 2_000_000;
  return { kind: 'ordinary', id: 'settlement-a', name: 'A', planetId: 'mars', regionId,
    environment: 'surface', primaryFocus: 'agriculture', foundedYear: 2040,
    population, secondaryFocus: null,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
}

function firstOwnedGeometry(mesh: THREE.Mesh): THREE.BufferGeometry {
  let found: THREE.BufferGeometry | null = null;
  const surface = mesh.getObjectByName('colonization-surface-settlement-a');
  surface?.traverse((object) => {
    if (!found && object !== surface && (object instanceof THREE.Mesh || object instanceof THREE.Points)) {
      found = object.geometry;
    }
  });
  if (!found) throw new Error('Expected a controller-owned geometry');
  return found;
}
