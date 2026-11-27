import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import type { ColonizationPlanetDefinition, PlanetColonizationState,
  SettlementDevelopmentStage, SettlementState } from '@app/core/models';
import { OrreryColonizationSurfaceController } from './orrery-colonization-surface-controller';
import type { ColonizationSurfaceFrame,
  ColonizationSurfacePalette } from './orrery-colonization-surface.model';
import { createOrreryPlanetCollections } from './orrery-runtime-state';

const definition = marsJson as unknown as ColonizationPlanetDefinition;
const venusDefinition = venusJson as unknown as ColonizationPlanetDefinition;
const palette: ColonizationSurfacePalette = { urban: '#aaa', fields: '#7a7',
  infrastructure: '#ccc', transport: '#ddd', protectedEdge: '#4a7', lights: '#fd7',
  candidateContour: '#888', selectedContour: '#fa0' };

describe('orrery colonization surface controller', () => {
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

  it('keeps temporary contours in Colonization mode only', () => {
    const { controller, mesh } = setup();
    controller.update(frame(stateWith(), { selectedRegionId: 'mars_elysium' }));
    expect(controller.inspect().contourRegionIds).toHaveLength(definition.regions.length);
    expect(mesh.getObjectByName('colonization-selected-contour-mars_elysium')).toBeDefined();
    controller.update(frame(stateWith(), { activeModePlanetId: null }));
    expect(controller.inspect().contourRegionIds).toEqual([]);
  });

  it('draws only selectable expansion contours after a pioneer settlement', () => {
    const { controller } = setup();
    controller.update(frame(stateWith(settlement('pioneer'))));
    const contours = controller.inspect().contourRegionIds;
    expect(contours).toContain('mars_borealis');
    expect(contours).not.toContain('mars_arcadia');
    expect(contours).not.toContain('mars_elysium');
  });

  it('cleans resources on planet switch and returns to stable counts across cycles', () => {
    const { controller } = setup();
    const active = frame(stateWith(settlement('developed')));
    controller.update(active);
    const baseline = controller.inspect();
    controller.update(frame(null, { focusedPlanetId: 'venus', activeModePlanetId: 'venus',
      definition: null }));
    expect(controller.inspect()).toEqual({ settlementIds: [], contourRegionIds: [],
      geometries: 0, materials: 0 });
    controller.update(active);
    expect(controller.inspect()).toEqual(baseline);
    for (let cycle = 0; cycle < 3; cycle += 1) {
      controller.update({ ...active, activeModePlanetId: null });
      expect(controller.inspect().contourRegionIds).toEqual([]);
      controller.update({ ...active, activeModePlanetId: 'mars' });
      expect(controller.inspect()).toEqual(baseline);
    }
    controller.clear();
    expect(controller.inspect().geometries).toBe(0);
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
    const venusCity: SettlementState = { ...base, planetId: 'venus',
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
});

function setup(): { controller: OrreryColonizationSurfaceController; mesh: THREE.Mesh } {
  const collections = createOrreryPlanetCollections();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.55), new THREE.MeshBasicMaterial());
  collections.planetMeshes.set('mars', mesh);
  collections.planetMeshes.set('venus', new THREE.Mesh(
    new THREE.SphereGeometry(0.58), new THREE.MeshBasicMaterial()));
  const controller = new OrreryColonizationSurfaceController(collections);
  controller.configurePalette(palette);
  return { controller, mesh };
}

function frame(state: PlanetColonizationState | null,
  changes: Partial<ColonizationSurfaceFrame> = {}): ColonizationSurfaceFrame {
  return { focusedPlanetId: 'mars', activeModePlanetId: 'mars', selectedRegionId: null,
    currentPhaseId: 'mars_phase_4_water', gameYear: 2050, definition, state, ...changes };
}

function stateWith(...settlements: SettlementState[]): PlanetColonizationState {
  return { planetId: 'mars', isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: ['surface'], availableSettlers: 0,
    earthSettlerReserve: 0, earthSettlerQueue: 0, earthSettlerTransits: [],
    settlements: Object.fromEntries(settlements.map((item) => [item.id, item])), commitments: [],
    lastSimulatedYear: 2050, lastSettlerGrantYear: 2050, lastProjectionPhaseId: null,
    completedTransitionIds: [], cloudSettlementProjects: {}, historicalFacts: {
      firstMillion: null, centennials: {}, firstSurfaceDescent: null,
      formerCapitalSettlementIds: [], capitalOvertaking: null } };
}

function settlement(stage: SettlementDevelopmentStage, regionId = 'mars_elysium'): SettlementState {
  return { id: 'settlement-a', name: 'A', planetId: 'mars', regionId,
    plannedRegionId: null, type: 'surface', foundedYear: 2040, population: 1_000_000,
    growthAnchorPopulation: 1_000_000, growthAnchorYear: 2040, developmentStage: stage,
    completedDevelopmentInvestments: 3,
    investedMercuryResources: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    isCapital: false, cloudSettlementState: null, transitionState: null };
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
