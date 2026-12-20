import { computed, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import type {
  ActiveResearchTrack,
  ResearchNode,
  ResearchSlot,
  ResearchTrack,
  ResearchTrackStartedEvent,
  TechEffect,
  TechNode,
} from '@app/core/models';

export function makeTrackDef(overrides: Partial<ResearchTrack> = {}): ResearchTrack {
  return {
    id: 'test_track',
    displayName: 'Test Track',
    planet: 'mars',
    rpCost: 20,
    durationYears: 5,
    description: 'A test track.',
    prerequisiteTech: 'prereq_tech',
    onCompleteEffects: [],
    ...overrides,
  };
}

export function makeActiveTrack(overrides: Partial<ActiveResearchTrack> = {}): ActiveResearchTrack {
  return {
    trackId: 'test_track',
    planetId: 'mars',
    slotId: 'earth_core_1',
    isPaused: false,
    startYear: 2033,
    elapsedBeforeStart: 0,
    ...overrides,
  };
}

export function makeTechNode(overrides: Partial<TechNode> = {}): TechNode {
  return {
    id: 'test_node',
    planet: 'earth',
    displayName: 'Test Node',
    category: 'capability',
    tier: 1,
    description: 'A test tech node.',
    outcomeSummary: ['A test outcome.'],
    unlockCondition: 'Available for tests.',
    prerequisites: [],
    spilloverPrerequisites: [],
    rpCost: 20,
    durationYears: 5,
    effects: [],
    ...overrides,
  };
}

export function makeGameStateFake(opts: {
  completedTechs?: string[];
  activeResearch?: ActiveResearchTrack[];
  usedRpCapacity?: number;
  totalRpCapacity?: number;
  gameYear?: number;
  visibleResearchSlots?: ResearchSlot[];
} = {}) {
  const completedTechs = signal<string[]>(opts.completedTechs ?? []);
  const activeResearch = signal<ActiveResearchTrack[]>(opts.activeResearch ?? []);
  const gameYearSig = signal<number>(opts.gameYear ?? 2033);
  const timelineRevision = signal(0);
  const timelineOriginYear = signal(opts.gameYear ?? 2033);
  const simulationMonthOfYear = signal(0);
  const pendingSimulationMonths = signal(0);
  const visibleSlotsSig = signal<ResearchSlot[]>(
    opts.visibleResearchSlots ?? [
      { id: 'earth_core_1', displayName: 'Earth Research I', planetId: 'earth', kind: 'default' },
      { id: 'earth_core_2', displayName: 'Earth Research II', planetId: 'earth', kind: 'default' },
    ],
  );
  const occupiedResearchSlotIds = computed(() => {
    const occupied = new Set<string>();
    for (const track of activeResearch()) {
      if (!track.isPaused && track.slotId) occupied.add(track.slotId);
    }
    return occupied;
  });

  return {
    completedTechs: completedTechs.asReadonly(),
    activeResearch: activeResearch.asReadonly(),
    gameYear: gameYearSig.asReadonly(),
    timelineRevision: timelineRevision.asReadonly(),
    timelineOriginYear: timelineOriginYear.asReadonly(),
    simulationMonthOfYear: simulationMonthOfYear.asReadonly(),
    pendingSimulationMonths: pendingSimulationMonths.asReadonly(),
    usedRpCapacity: signal<number>(opts.usedRpCapacity ?? 0).asReadonly(),
    totalRpCapacity: signal<number>(opts.totalRpCapacity ?? 60).asReadonly(),
    visibleResearchSlots: visibleSlotsSig.asReadonly(),
    occupiedResearchSlotIds,
    availableResearchSlots: computed(() => visibleSlotsSig().filter((slot) => !occupiedResearchSlotIds().has(slot.id))),
    _advanceYear: () => gameYearSig.update((year) => year + 1),
    advanceSimulationMonth: vi.fn(() => {
      if (pendingSimulationMonths() === 0) return;
      pendingSimulationMonths.update((count) => count - 1);
      if (simulationMonthOfYear() === 11) {
        simulationMonthOfYear.set(0);
        gameYearSig.update((year) => year + 1);
      } else {
        simulationMonthOfYear.update((month) => month + 1);
      }
    }),
    completeResearch: vi.fn((trackId: string) => {
      activeResearch.update((tracks) => tracks.filter((track) => track.trackId !== trackId));
      completedTechs.update((techs) => (techs.includes(trackId) ? techs : [...techs, trackId]));
    }),
    startResearch: vi.fn((trackId: string, planetId: string, startYear: number, slotId: string | null = null) => {
      activeResearch.update((tracks) => [
        ...tracks,
        { trackId, planetId, slotId, isPaused: false, startYear, elapsedBeforeStart: 0 },
      ]);
    }),
    pauseResearch: vi.fn((trackId: string) => {
      const year = gameYearSig();
      activeResearch.update((tracks) => tracks.map((track) =>
        track.trackId === trackId
          ? { ...track, isPaused: true, elapsedBeforeStart: track.elapsedBeforeStart + (year - track.startYear), startYear: year }
          : track));
    }),
    resumeResearch: vi.fn((trackId: string, slotId: string | null = null) => {
      const year = gameYearSig();
      activeResearch.update((tracks) => tracks.map((track) =>
        track.trackId === trackId ? { ...track, slotId, isPaused: false, startYear: year } : track));
    }),
  };
}

export function makeDataFake(tracks: ResearchTrack[] = [], techNodes: TechNode[] = []) {
  const trackNodes = tracks.map((track): ResearchNode => ({
    id: track.id,
    planet: track.planet,
    displayName: track.displayName,
    category: 'capability',
    tier: 1,
    durationYears: track.durationYears,
    description: track.description,
    outcomeSummary: [],
    unlockCondition: track.prerequisiteTech ? `Complete ${track.prerequisiteTech}.` : 'Available for tests.',
    prerequisites: track.prerequisiteTech ? [track.prerequisiteTech] : [],
    spilloverPrerequisites: [],
    effects: track.onCompleteEffects,
  }));
  const techResearchNodes = techNodes.map((node): ResearchNode => ({
    id: node.id,
    planet: node.planet,
    displayName: node.displayName,
    category: node.category ?? 'capability',
    tier: (node.tier ?? 1) as 1 | 2 | 3,
    durationYears: node.durationYears,
    description: node.description,
    outcomeSummary: node.outcomeSummary,
    unlockCondition: node.unlockCondition ?? 'Available for tests.',
    prerequisites: node.prerequisites,
    prerequisiteMode: node.prerequisiteMode,
    spilloverPrerequisites: node.spilloverPrerequisites,
    spilloverGate: node.spilloverGate,
    effects: node.effects,
    collaborative: node.collaborative,
    colonySlotPlanet: node.colonySlotPlanet,
  }));
  const researchNodes = [
    ...trackNodes,
    ...techResearchNodes,
  ];
  return {
    getResearchNode: vi.fn((id: string) => researchNodes.find((node) => node.id === id) ?? null),
    getResearchTrack: vi.fn((id: string) => tracks.find((track) => track.id === id) ?? null),
    getTechNode: vi.fn((id: string) => techNodes.find((node) => node.id === id) ?? trackNodes.find((node) => node.id === id) ?? null),
  };
}

export function makeEventBusFake(): {
  researchCompleted$: Subject<string>;
  researchTrackStarted$: Subject<ResearchTrackStartedEvent>;
} {
  return {
    researchCompleted$: new Subject<string>(),
    researchTrackStarted$: new Subject<ResearchTrackStartedEvent>(),
  };
}

export function makeTechTreeFake(): {
  applyEffects: ReturnType<typeof vi.fn>;
  completeNodeResearch: ReturnType<typeof vi.fn>;
  canUnlock: ReturnType<typeof vi.fn>;
} {
  return {
    applyEffects: vi.fn((_effects: TechEffect[], _planetId: string) => undefined),
    completeNodeResearch: vi.fn((_planetId: string, _nodeId: string) => undefined),
    canUnlock: vi.fn((_planetId: string, _nodeId: string) => false),
  };
}
