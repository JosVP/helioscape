import { signal } from '@angular/core';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import type { MercuryComponent } from '@app/core/services/data.service';
import type { MercuryQueueEntry, PlanetBioState, ResourceStore } from '@app/core/models';

export function makeResourceStore(overrides: Partial<ResourceStore> = {}): ResourceStore {
  return { commonOre: 0, rareMetals: 0, polarVolatiles: 0, ...overrides };
}

export function makeComponent(overrides: Partial<MercuryComponent> = {}): MercuryComponent {
  return {
    id: 'odn',
    displayName: 'Orbital Deployment Network',
    description: 'Test component',
    buildTimeYears: 40,
    cost: makeResourceStore({ rareMetals: 60, polarVolatiles: 20 }),
    unlockCondition: null,
    maxInstances: 1,
    targetEffect: 'odn',
    ...overrides,
  };
}

export function makeQueueEntry(overrides: Partial<MercuryQueueEntry> = {}): MercuryQueueEntry {
  return {
    componentId: 'odn',
    targetPlanet: 'mars',
    progressYears: 0,
    totalYears: 40,
    ...overrides,
  };
}

export function makePlanetBioState(overrides: Partial<PlanetBioState> = {}): PlanetBioState {
  return {
    currentPhaseIndex: 0,
    phases: [],
    odnBuilt: false,
    bioreactorBatchesActive: 0,
    precipitationEnginesBuilt: 0,
    atmosphericCatalystShipsBuilt: 0,
    requestsSent: [],
    discoveredOrganisms: [],
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Fakes
// ---------------------------------------------------------------------------

export function makeGameStateFake(opts: {
  queue?: MercuryQueueEntry[];
  resources?: ResourceStore;
  buildings?: { id: string; buildingId: string; col: number; row: number; status: 'building' | 'operational'; buildProgressYears: number; totalBuildYears: number }[];
  bioPhases?: Record<string, PlanetBioState>;
  completedTechs?: string[];
  earthFlags?: Record<string, boolean>;
  gameYear?: number;
} = {}) {
  const queueSig = signal<MercuryQueueEntry[]>(opts.queue ?? []);
  const resourcesSig = signal<ResourceStore>(opts.resources ?? makeResourceStore({ commonOre: 1000, rareMetals: 1000, polarVolatiles: 1000 }));
  const availableResourcesSig = signal<ResourceStore>(opts.resources ?? makeResourceStore({ commonOre: 1000, rareMetals: 1000, polarVolatiles: 1000 }));
  const buildingsSig = signal(opts.buildings ?? []);
  const bioPhasesSig = signal<Record<string, PlanetBioState>>(opts.bioPhases ?? {});
  const completedTechsSig = signal<string[]>(opts.completedTechs ?? []);
  const earthFlagsSig = signal<Record<string, boolean>>(opts.earthFlags ?? {});
  const gameYearSig = signal<number>(opts.gameYear ?? 2033);

  return {
    mercuryBuildQueue: queueSig.asReadonly(),
    mercuryResources: resourcesSig.asReadonly(),
    mercuryAvailableResources: availableResourcesSig.asReadonly(),
    mercuryBuildings: buildingsSig.asReadonly(),
    bioPhases: bioPhasesSig.asReadonly(),
    completedTechs: completedTechsSig.asReadonly(),
    earthFlags: earthFlagsSig.asReadonly(),
    gameYear: gameYearSig.asReadonly(),

    // Write helpers for test setup
    _setQueue: (v: MercuryQueueEntry[]) => queueSig.set(v),
    _setResources: (v: ResourceStore) => resourcesSig.set(v),
    _setBuildings: (v: Array<{ id: string; buildingId: string; col: number; row: number; status: 'building' | 'operational'; buildProgressYears: number; totalBuildYears: number }>) => buildingsSig.set(v),
    _setBioPhases: (v: Record<string, PlanetBioState>) => bioPhasesSig.set(v),
    _advanceYear: () => gameYearSig.update((y) => y + 1),

    // Mutation spies — simulate real side-effects for chained assertions.
    enqueueMercuryComponent: vi.fn((entry: MercuryQueueEntry) => {
      queueSig.update((q) => [...q, entry]);
    }),
    advanceMercuryBuildProgress: vi.fn(() => {
      queueSig.update((q) => {
        if (q.length === 0) return q;
        const [first, ...rest] = q;
        return [{ ...first, progressYears: first.progressYears + 1 }, ...rest];
      });
    }),
    shiftMercuryBuildQueue: vi.fn(() => {
      let shifted: MercuryQueueEntry | undefined;
      queueSig.update((q) => {
        if (q.length === 0) return q;
        const [first, ...rest] = q;
        shifted = first;
        return rest;
      });
      return shifted;
    }),
    applyComponentArrival: vi.fn((planetId: string, componentId: string) => {
      bioPhasesSig.update((phases) => {
        const planet = phases[planetId];
        if (!planet) return phases;
        switch (componentId) {
          case 'odn':
            return { ...phases, [planetId]: { ...planet, odnBuilt: true } };
          case 'precipitationEngine':
            return { ...phases, [planetId]: { ...planet, precipitationEnginesBuilt: planet.precipitationEnginesBuilt + 1 } };
          case 'atmosphericCatalystShip':
            return { ...phases, [planetId]: { ...planet, atmosphericCatalystShipsBuilt: planet.atmosphericCatalystShipsBuilt + 1 } };
          case 'bioreactor':
            return { ...phases, [planetId]: { ...planet, bioreactorBatchesActive: planet.bioreactorBatchesActive + 1 } };
          default:
            return phases;
        }
      });
    }),
    updateMercuryResources: vi.fn((delta: Partial<ResourceStore>) => {
      resourcesSig.update((r) => ({
        commonOre: r.commonOre + (delta.commonOre ?? 0),
        rareMetals: r.rareMetals + (delta.rareMetals ?? 0),
        polarVolatiles: r.polarVolatiles + (delta.polarVolatiles ?? 0),
      }));
    }),
  };
}

export function makeDataFake(components: MercuryComponent[] = []) {
  const mercuryBuildings = [
    {
      id: 'refinery',
      displayName: 'Rare Metals Refinery',
      description: 'Test refinery',
      category: 'buildings',
      cost: makeResourceStore({ commonOre: 30, rareMetals: 5 }),
      energyDrawGw: 4,
      buildTimeYears: 5,
      repeatable: true,
      maxInstances: null,
      unlockCondition: null,
      placementRule: 'crater_rim',
      allowedSlotType: 'refinery',
      footprint: [[0, 0], [1, 0], [0, 1], [1, 1]] as [number, number][],
      effects: [{ type: 'resource_rate', resourceId: 'rareMetals', rate: 4 }],
    },
    {
      id: 'solar_array',
      displayName: 'Solar Array',
      description: 'Test solar',
      category: 'buildings',
      cost: makeResourceStore({ commonOre: 15, rareMetals: 5 }),
      energyDrawGw: -8,
      buildTimeYears: 2,
      repeatable: true,
      maxInstances: null,
      unlockCondition: null,
      placementRule: 'flat',
      allowedSlotType: null,
      footprint: [[0, 0], [1, 0], [0, 1], [1, 1]] as [number, number][],
      effects: [{ type: 'dyson_panels_per_year', amount: 1 }],
    },
  ];

  const mercuryMap = {
    gridCols: 128,
    gridRows: 128,
    terrainRules: [],
    craterOverrides: [],
    slots: [
      { id: 'r_10_10', col: 10, row: 10, slotType: 'refinery', reserved: true, adjacentTo: [], startingZone: null },
      { id: 'r_11_10', col: 11, row: 10, slotType: 'refinery', reserved: true, adjacentTo: [], startingZone: null },
      { id: 'r_10_11', col: 10, row: 11, slotType: 'refinery', reserved: true, adjacentTo: [], startingZone: null },
      { id: 'r_11_11', col: 11, row: 11, slotType: 'refinery', reserved: true, adjacentTo: [], startingZone: null },
    ],
    miningLocations: [],
    startingZones: [],
  };

  return {
    getMercuryComponent: vi.fn((id: string) => components.find((c) => c.id === id)),
    getAllMercuryComponents: vi.fn(() => components),
    getMercuryMapData: vi.fn(() => mercuryMap),
    getMercuryNoBuildZones: vi.fn(() => []),
    getMercuryBuilding: vi.fn((id: string) => mercuryBuildings.find((b) => b.id === id)),
  };
}

export function makeEventBusFake() {
  return {
    mercuryBuildCompleted$: new Subject<string>(),
  };
}

