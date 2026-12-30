import { signal } from '@angular/core';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import type { MercuryComponent } from '@app/core/services/data.service';
import type { MercuryComponentDelivery, MercuryMinerState, MercuryQueueEntry, PlacedBuilding,
  PlanetBioState, ResourceStore } from '@app/core/models';
import { createInitialEuropaImpactMission } from '@app/core/models';
import { advanceMercuryWorkMonth } from '@app/core/models/mercury-work-progress';
import { canPayMercuryPayment, quoteMercuryPayment } from '@app/core/models/mercury-payment';
export { makeDataFake } from './mercury-build.service.spec-data';

export function makeResourceStore(overrides: Partial<ResourceStore> = {}): ResourceStore {
  return { commonOre: 0, rareMetals: 0, polarVolatiles: 0, ...overrides };
}
export function makeComponent(overrides: Partial<MercuryComponent> = {}): MercuryComponent {
  return { id: 'odn', displayName: 'Orbital Deployment Network', description: 'Test component',
    buildTimeYears: 40, cost: makeResourceStore({ rareMetals: 60, polarVolatiles: 20 }),
    unlockCondition: null, maxInstances: 1, targetEffect: 'odn', ...overrides };
}
export function makeQueueEntry(overrides: Partial<MercuryQueueEntry> = {}): MercuryQueueEntry {
  return { id: overrides.id ?? `test-queue-${++queueEntrySequence}`,
    componentId: 'odn', targetPlanet: 'mars', paidCost: makeResourceStore(),
    progressYears: 0, totalYears: 40, ...overrides };
}
let queueEntrySequence = 0;
export function makePlanetBioState(overrides: Partial<PlanetBioState> = {}): PlanetBioState {
  return { currentPhaseIndex: 0, phases: [], odnBuilt: false, bioreactorBatchesActive: 0,
    precipitationEnginesBuilt: 0, atmosphericCatalystShipsBuilt: 0, requestsSent: [],
    discoveredOrganisms: [], ...overrides };
}
interface StateOptions {
  queue?: MercuryQueueEntry[];
  deliveries?: MercuryComponentDelivery[];
  resources?: ResourceStore;
  resourceRates?: ResourceStore;
  buildings?: PlacedBuilding[];
  bioPhases?: Record<string, PlanetBioState>;
  completedTechs?: string[];
  earthFlags?: Record<string, boolean>;
  gameYear?: number;
}
export function makeGameStateFake(opts: StateOptions = {}) {
  const queue = signal(opts.queue ?? []);
  const deliveries = signal(opts.deliveries ?? []);
  const resources = signal(opts.resources ?? makeResourceStore({ commonOre: 1000, rareMetals: 1000, polarVolatiles: 1000 }));
  const buildings = signal(opts.buildings ?? []);
  const miners = signal<MercuryMinerState>({ poolCount: 0, assignments: {} });
  const bioPhases = signal(opts.bioPhases ?? {});
  const colonization = signal({ annualResourceLedger: null });
  const earthFlags = signal(opts.earthFlags ?? {});
  const year = signal(opts.gameYear ?? 2033);
  const enqueue = vi.fn((entry: MercuryQueueEntry) => queue.update(entries => [...entries, entry]));
  const update = vi.fn((delta: Partial<ResourceStore>) => resources.update(state => ({
    commonOre: state.commonOre + (delta.commonOre ?? 0), rareMetals: state.rareMetals + (delta.rareMetals ?? 0),
    polarVolatiles: state.polarVolatiles + (delta.polarVolatiles ?? 0),
  })));
  return {
    quoteMercuryPayment,
    getMercuryPaymentMultiplier: () => 1,
    commitMercuryComponentOrder: vi.fn((entry: MercuryQueueEntry) => {
      if (!canPayMercuryPayment(resources(), entry.paidCost)) return false;
      update({ commonOre: -entry.paidCost.commonOre, rareMetals: -entry.paidCost.rareMetals,
        polarVolatiles: -entry.paidCost.polarVolatiles });
      enqueue(entry);
      return true;
    }),
    mercuryBuildQueue: queue.asReadonly(), mercuryComponentDeliveries: deliveries.asReadonly(),
    mercuryResources: resources.asReadonly(), mercuryAvailableResources: resources.asReadonly(),
    colonization: colonization.asReadonly(),
    mercuryResourceRates: signal(opts.resourceRates ?? makeResourceStore()).asReadonly(),
    mercuryBuildings: buildings.asReadonly(), mercuryMiners: miners.asReadonly(),
    bioPhases: bioPhases.asReadonly(), completedTechs: signal(opts.completedTechs ?? []).asReadonly(),
    earthFlags: earthFlags.asReadonly(), gameYear: year.asReadonly(),
    timelineRevision: signal(0).asReadonly(),
    timelineOriginYear: year.asReadonly(),
    beginAnnualMercuryAccounting: vi.fn(),
    recordAnnualMercuryMining: vi.fn(),
    europaState: signal({ missionAuthorised: false, impactYear: 0, impacted: false,
      lifeConfirmed: false, venusSolarDayResult: 0, venusOceanCoverageResult: 0 }).asReadonly(),
    europaImpactMission: signal(createInitialEuropaImpactMission()).asReadonly(),
    _setQueue: (value: MercuryQueueEntry[]) => queue.set(value),
    _setDeliveries: (value: MercuryComponentDelivery[]) => deliveries.set(value),
    _setResources: (value: ResourceStore) => resources.set(value),
    _setBuildings: (value: PlacedBuilding[]) => buildings.set(value),
    _setBioPhases: (value: Record<string, PlanetBioState>) => bioPhases.set(value),
    _advanceYear: () => year.update((value) => value + 1),
    enqueueMercuryComponent: enqueue,
    addMercuryComponentDelivery: vi.fn((entry: MercuryComponentDelivery) => deliveries.update((entries) => [...entries, entry])),
    removeMercuryComponentDelivery: vi.fn((id: string) => deliveries.update((entries) => entries.filter((entry) => entry.id !== id))),
    advanceMercuryBuildProgress: vi.fn(() => queue.update(([head, ...rest]) =>
      head ? [{ ...head, progressYears: advanceMercuryWorkMonth(head.progressYears, head.totalYears) }, ...rest] : [])),
    updateBuildingProgress: vi.fn((id: string, progress: number) =>
      buildings.update((entries) => entries.map((entry) => entry.id === id
        ? { ...entry, buildProgressYears: progress } : entry))),
    updateBuildingStatus: vi.fn((id: string, status: 'building' | 'operational', commissionedYear = year()) =>
      buildings.update((entries) => entries.map((entry) => entry.id === id
        ? { ...entry, status, commissionedYear: status === 'operational' ? commissionedYear : undefined } : entry))),
    addMinerToPool: vi.fn((count: number) => miners.update((state) => ({ ...state, poolCount: state.poolCount + count }))),
    assignMiner: vi.fn((id: string) => miners.update((state) => ({ poolCount: state.poolCount - 1,
      assignments: { ...state.assignments, [id]: (state.assignments[id] ?? 0) + 1 } }))),
    shiftMercuryBuildQueue: vi.fn(() => {
      const head = queue()[0];
      queue.update((entries) => entries.slice(1));
      return head;
    }),
    applyComponentArrival: vi.fn((planetId: string, componentId: string) => bioPhases.update((phases) => {
      const planet = phases[planetId];
      if (!planet) return phases;
      switch (componentId) {
        case 'odn': return { ...phases, [planetId]: { ...planet, odnBuilt: true } };
        case 'atmosphericCatalystShip': return { ...phases, [planetId]: { ...planet,
          atmosphericCatalystShipsBuilt: planet.atmosphericCatalystShipsBuilt + 1 } };
        case 'bioreactor': return { ...phases, [planetId]: { ...planet,
          bioreactorBatchesActive: planet.bioreactorBatchesActive + 1 } };
        default: return phases;
      }
    })),
    setEarthFlag: vi.fn((flag: string, value: boolean) => earthFlags.update((flags) => ({ ...flags, [flag]: value }))),
    updateMercuryResources: update,
  };
}
export function makeEventBusFake() { return { mercuryBuildCompleted$: new Subject<string>() }; }

