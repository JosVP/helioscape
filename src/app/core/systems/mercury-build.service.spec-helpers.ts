import { signal } from '@angular/core';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import type { MercuryComponent } from '@app/core/services/data.service';
import type { MercuryComponentDelivery, MercuryMinerState, MercuryQueueEntry, PlacedBuilding, PlanetBioState, ResourceStore } from '@app/core/models';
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
export function makeGameStateFake(opts: {
  queue?: MercuryQueueEntry[];
  resources?: ResourceStore;
  resourceRates?: ResourceStore;
  buildings?: PlacedBuilding[];
  bioPhases?: Record<string, PlanetBioState>;
  completedTechs?: string[];
  earthFlags?: Record<string, boolean>;
  gameYear?: number;
  deliveries?: MercuryComponentDelivery[];
} = {}) {
  const queueSig = signal<MercuryQueueEntry[]>(opts.queue ?? []);
  const resourcesSig = signal<ResourceStore>(opts.resources ?? makeResourceStore({ commonOre: 1000, rareMetals: 1000, polarVolatiles: 1000 }));
  const availableResourcesSig = signal<ResourceStore>(opts.resources ?? makeResourceStore({ commonOre: 1000, rareMetals: 1000, polarVolatiles: 1000 }));
  const resourceRatesSig = signal<ResourceStore>(opts.resourceRates ?? makeResourceStore());
  const buildingsSig = signal(opts.buildings ?? []);
  const minersSig = signal<MercuryMinerState>({ poolCount: 0, assignments: {} });
  const bioPhasesSig = signal<Record<string, PlanetBioState>>(opts.bioPhases ?? {});
  const completedTechsSig = signal<string[]>(opts.completedTechs ?? []);
  const earthFlagsSig = signal<Record<string, boolean>>(opts.earthFlags ?? {});
  const gameYearSig = signal<number>(opts.gameYear ?? 2033);
  const deliveriesSig = signal<MercuryComponentDelivery[]>(opts.deliveries ?? []);
  return {
    mercuryBuildQueue: queueSig.asReadonly(),
    mercuryResources: resourcesSig.asReadonly(),
    mercuryAvailableResources: availableResourcesSig.asReadonly(),
    mercuryResourceRates: resourceRatesSig.asReadonly(),
    mercuryBuildings: buildingsSig.asReadonly(),
    mercuryMiners: minersSig.asReadonly(),
    bioPhases: bioPhasesSig.asReadonly(),
    completedTechs: completedTechsSig.asReadonly(),
    earthFlags: earthFlagsSig.asReadonly(),
    gameYear: gameYearSig.asReadonly(),
    mercuryComponentDeliveries: deliveriesSig.asReadonly(),
    _setQueue: (v: MercuryQueueEntry[]) => queueSig.set(v),
    _setResources: (v: ResourceStore) => resourcesSig.set(v),
    _setBuildings: (v: PlacedBuilding[]) => buildingsSig.set(v),
    _setBioPhases: (v: Record<string, PlanetBioState>) => bioPhasesSig.set(v),
    _advanceYear: () => gameYearSig.update((y) => y + 1),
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
    updateBuildingProgress: vi.fn(),
    updateBuildingStatus: vi.fn((id: string, status: 'building' | 'operational') => {
      buildingsSig.update((buildings) => buildings.map((building) =>
        building.id === id ? { ...building, status } : building));
    }),
    addMinerToPool: vi.fn((count: number) => minersSig.update((miners) =>
      ({ ...miners, poolCount: miners.poolCount + count }))),
    assignMiner: vi.fn((slotId: string) => {
      minersSig.update((miners) => ({ poolCount: miners.poolCount - 1, assignments: {
        ...miners.assignments, [slotId]: (miners.assignments[slotId] ?? 0) + 1,
      }}));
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
    addMercuryComponentDelivery: vi.fn((delivery: MercuryComponentDelivery) => {
      deliveriesSig.update((deliveries) => [...deliveries, delivery]);
    }),
    removeMercuryComponentDelivery: vi.fn((deliveryId: string) => {
      deliveriesSig.update((deliveries) => deliveries.filter(({ id }) => id !== deliveryId));
    }),
    applyComponentArrival: vi.fn((planetId: string, componentId: string) => {
      bioPhasesSig.update((phases) => {
        const planet = phases[planetId];
        if (!planet) return phases;
        switch (componentId) {
          case 'odn':
            return { ...phases, [planetId]: { ...planet, odnBuilt: true } };
          case 'atmosphericCatalystShip':
            return { ...phases, [planetId]: { ...planet, atmosphericCatalystShipsBuilt: planet.atmosphericCatalystShipsBuilt + 1 } };
          case 'bioreactor':
            return { ...phases, [planetId]: { ...planet, bioreactorBatchesActive: planet.bioreactorBatchesActive + 1 } };
          default:
            return phases;
        }
      });
    }),
    setEarthFlag: vi.fn((flag: string, value: boolean) => {
      earthFlagsSig.update((flags) => ({ ...flags, [flag]: value }));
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
      includedMiners: 1,
      minerCapacity: 3,
      footprint: [[0, 0], [1, 0], [0, 1], [1, 1]] as [number, number][],
      effects: [{ type: 'resource_rate', resourceId: 'rareMetals', rate: 4 }],
    },
    {
      id: 'miner',
      displayName: 'Miner Unit',
      description: 'Test miner',
      category: 'units',
      cost: makeResourceStore({ commonOre: 5 }),
      energyDrawGw: 1,
      buildTimeYears: 2,
      repeatable: true,
      maxInstances: null,
      unlockCondition: null,
      placementRule: 'flat',
      allowedSlotType: null,
      footprint: [],
      effects: [{ type: 'resource_rate', resourceId: 'commonOre', rate: 0 }],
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
    getMercuryDestination: vi.fn((id: string) => ({ id, displayName: id, transitYears: 1 })),
    getMercuryMapData: vi.fn(() => mercuryMap),
    getMercurySlot: vi.fn((id: string) => mercuryMap.slots.find((slot) => slot.id === id)),
    getMercuryNoBuildZones: vi.fn(() => []),
    getMercuryBuilding: vi.fn((id: string) => mercuryBuildings.find((b) => b.id === id)),
  };
}
export function makeEventBusFake() { return { mercuryBuildCompleted$: new Subject<string>() }; }

