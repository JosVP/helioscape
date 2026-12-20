import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Subject } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NotificationService } from './notification.service';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import type {
  AdjacentRegionAvailableEvent, CultureEvent, DevelopmentThresholdReachedEvent,
  ColonizationHistoryMilestoneEvent, RegionalProjectionChangedEvent, ResearchTrack,
  SettlersArrivedEvent, SettlersAvailableEvent, TechNode,
} from '@app/core/models';

function makeTechNode(overrides: Partial<TechNode> = {}): TechNode {
  return {
    id: 'earth_advanced_renewables',
    planet: 'earth',
    displayName: 'Advanced Renewables Integration',
    description: 'We integrate advanced renewables.',
    outcomeSummary: ['Enables later Earth research.'],
    prerequisites: [],
    spilloverPrerequisites: [],
    rpCost: 20,
    durationYears: 10,
    effects: [],
    ...overrides,
  };
}
function makeResearchTrack(overrides: Partial<ResearchTrack> = {}): ResearchTrack {
  return {
    id: 'earth_fusion_ignition_theory_track',
    displayName: 'Fusion Ignition Theory Program',
    planet: 'earth',
    rpCost: 50,
    durationYears: 40,
    description: 'We test a research track.',
    prerequisiteTech: 'earth_deuterium_extraction_track',
    onCompleteEffects: [{ type: 'unlock_tech', target: 'earth_fusion_ignition_theory' }],
    ...overrides,
  };
}
function makeCultureEvent(overrides: Partial<CultureEvent> = {}): CultureEvent {
  return {
    id: 'ce_fusion_theory_complete',
    title: 'Fusion Theory Complete',
    narratorText: 'We cross a threshold.',
    portrait: '/assets/ai/svg/portraits/ce_fusion_theory_complete.svg',
    choices: [],
    tags: [],
    trigger: { type: 'tech_completed', techId: 'earth_fusion_ignition_theory' },
    presentation: 'modal',
    priority: false,
    ...overrides,
  };
}
function setup(opts: {
  techNodes?: TechNode[];
  tracks?: ResearchTrack[];
  events?: CultureEvent[];
  year?: number;
} = {}) {
  const researchCompleted$ = new Subject<string>();
  const settlersAvailable$ = new Subject<SettlersAvailableEvent>();
  const settlersArrived$ = new Subject<SettlersArrivedEvent>();
  const developmentThresholdReached$ = new Subject<DevelopmentThresholdReachedEvent>();
  const adjacentRegionAvailable$ = new Subject<AdjacentRegionAvailableEvent>();
  const regionalProjectionChanged$ = new Subject<RegionalProjectionChangedEvent>();
  const colonizationHistoryMilestone$ = new Subject<ColonizationHistoryMilestoneEvent>();
  const yearSignal = signal(opts.year ?? 2042);
  const techNodes = opts.techNodes ?? [];
  const tracks = opts.tracks ?? [];
  const events = opts.events ?? [];

  TestBed.configureTestingModule({
    providers: [
      NotificationService,
      {
        provide: EventBusService,
        useValue: { researchCompleted$, settlersAvailable$, settlersArrived$, developmentThresholdReached$,
          adjacentRegionAvailable$, regionalProjectionChanged$, colonizationHistoryMilestone$ },
      },
      {
        provide: GameStateService,
        useValue: { gameYear: yearSignal.asReadonly(), timelineRevision: signal(0).asReadonly() },
      },
      {
        provide: DataService,
        useValue: {
          getTechNode: vi.fn((id: string) => techNodes.find((node) => node.id === id)),
          getResearchTrack: vi.fn((id: string) => tracks.find((track) => track.id === id)),
          getCultureEvent: vi.fn((id: string) => events.find((event) => event.id === id)),
          getAllCultureEvents: vi.fn(() => events),
          getColonizationShared: vi.fn(() => ({ minimumFoundingSettlers: 10_000 })),
        },
      },
    ],
  });

  return { service: TestBed.inject(NotificationService), researchCompleted$, settlersAvailable$, settlersArrived$,
    developmentThresholdReached$, adjacentRegionAvailable$, regionalProjectionChanged$,
    colonizationHistoryMilestone$ };
}

describe('NotificationService', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('queues a lightweight notification when an ordinary tech research item completes', () => {
    const { service, researchCompleted$ } = setup({ techNodes: [makeTechNode()] });

    researchCompleted$.next('earth_advanced_renewables');
    expect(service.unreadNotifications()).toEqual([
      expect.objectContaining({
        sourceId: 'earth_advanced_renewables',
        title: 'Research complete: Advanced Renewables Integration',
        createdAtYear: 2042,
        kind: 'research-completed',
      }),
    ]);
  });

  it('suppresses generic notifications when completion has a modal culture event', () => {
    const { service, researchCompleted$ } = setup({
      tracks: [makeResearchTrack()],
      events: [makeCultureEvent()],
    });

    researchCompleted$.next('earth_fusion_ignition_theory_track');
    expect(service.unreadNotifications()).toEqual([]);
  });

  it('removes a notification when it is marked read', () => {
    const { service, researchCompleted$ } = setup({ techNodes: [makeTechNode()] });

    researchCompleted$.next('earth_advanced_renewables');
    const [notification] = service.unreadNotifications();
    service.markRead(notification.id);

    expect(service.unreadNotifications()).toEqual([]);
  });

  it('turns each typed colonization transition into one readable notification', () => {
    const setupResult = setup();
    setupResult.settlersAvailable$.next({ kind: 'settlers_available', transitionId: 'settlers:1',
      planetId: 'mars', amount: 50_000, availableSettlers: 50_000, grantYear: 2058 });
    setupResult.developmentThresholdReached$.next({ kind: 'development_threshold',
      transitionId: 'stage:1', planetId: 'mars', settlementId: 'elysium',
      settlementName: 'Elysium', stage: 'established' });
    setupResult.adjacentRegionAvailable$.next({ kind: 'adjacent_region',
      transitionId: 'adjacent:1', planetId: 'mars', regionId: 'arcadia',
      regionName: 'Arcadia' });
    setupResult.regionalProjectionChanged$.next({ kind: 'regional_projection',
      transitionId: 'projection:1', planetId: 'mars', regionId: 'arcadia',
      regionName: 'Arcadia', previousPhaseId: 'dry', currentPhaseId: 'water' });
    expect(setupResult.service.unreadNotifications().map((item) => item.kind)).toEqual([
      'settlers-available', 'development-threshold', 'adjacent-region',
      'regional-projection',
    ]);
    expect(setupResult.service.unreadNotifications().map((item) => item.sourceId)).toEqual([
      'settlers:1', 'stage:1', 'adjacent:1', 'projection:1',
    ]);
  });

  it('notifies at the actual year a funded settler flight reaches its target', () => {
    const setupResult = setup({ year: 2050 });
    setupResult.settlersArrived$.next({ kind: 'settlers_arrived',
      transitionId: 'settlers-arrival:flight-1', planetId: 'mars', amount: 10_000,
      settlementId: 'elysium', settlementName: 'Elysium', arrivalYear: 2049.5 });

    expect(setupResult.service.unreadNotifications()).toEqual([
      expect.objectContaining({ sourceId: 'settlers-arrival:flight-1',
        title: '10,000 settlers arrived at Elysium', createdAtYear: 2049.5,
        kind: 'settlers-arrived' }),
    ]);
  });

  it('only notifies actionable settler grants and batches same-year regional floods', () => {
    const setupResult = setup({ year: 2050 });
    setupResult.settlersAvailable$.next({ kind: 'settlers_available', transitionId: 'settlers:1',
      planetId: 'mars', amount: 60_000, availableSettlers: 160_000, grantYear: 2050 });
    for (const [index, name] of ['Arcadia', 'Utopia', 'Isidis'].entries()) {
      setupResult.adjacentRegionAvailable$.next({ kind: 'adjacent_region',
        transitionId: `adjacent:${index}`, planetId: 'mars', regionId: `region-${index}`,
        regionName: name });
    }
    expect(setupResult.service.unreadNotifications()).toHaveLength(1);
    expect(setupResult.service.unreadNotifications().map((item) => item.title)).toEqual([
      'New connected regions available on Mars',
    ]);
  });

  it('uses authored history milestone text and historical year', () => {
    const setupResult = setup({ year: 2200 });
    setupResult.colonizationHistoryMilestone$.next({ kind: 'colonization_history',
      historyKind: 'centennial', transitionId: 'history:mars:centennial:elysium',
      planetId: 'mars', settlementId: 'elysium', settlementName: 'Elysium', year: 2133,
      templateId: 'mars_city_centennial', notificationTitle: 'Elysium marks its centennial',
      cultureEventId: null });
    expect(setupResult.service.unreadNotifications()[0]).toEqual(expect.objectContaining({
      title: 'Elysium marks its centennial', createdAtYear: 2133,
      kind: 'colonization-history',
    }));
  });
});
