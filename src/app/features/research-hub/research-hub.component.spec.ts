import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ActiveResearchTrack, ResearchArcDefinition, ResearchLayoutData, ResearchNode, TimedResearchNode } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { PlanetUnlockService } from '@app/core/systems/planet-unlock.service';
import { ResearchService } from '@app/core/systems/research.service';
import { TechTreeService } from '@app/core/systems/tech-tree.service';
import { ResearchHubFeedbackService } from './research-hub-feedback.service';
import { ResearchHubComponent } from './research-hub.component';

const NODES: ResearchNode[] = [
  { ...makeNode({ id: 'earth_launch_mercury_mission', displayName: 'Launch Mercury Mission' }),
    openingAction: true, automaticMilestone: undefined, durationYears: undefined },
  makeNode({ id: 'earth_parent', displayName: 'Parent Research' }),
  makeNode({ id: 'earth_child', displayName: 'Child Research', prerequisites: ['earth_parent'] }),
  makeNode({ id: 'moon_spillover', planet: 'moon', displayName: 'Moon Spillover', spilloverPrerequisites: ['earth_parent'] }),
  makeNode({
    id: 'mars_transfer_target',
    planet: 'mars',
    displayName: 'Mars Transfer Target',
    transfersFrom: [
      { fromNodeId: 'earth_parent', effect: 'time_reduction', reason: 'shared tools', description: 'Earth tools shorten the work.' },
    ],
  }),
];

const LAYOUT: ResearchLayoutData = {
  hexSize: 38,
  hexGap: 12,
  clusters: [{ id: 'science', displayName: 'Science', anchor: { q: 0, r: -2 } }],
  bands: [{ tier: 1, displayName: 'Foundations', startR: -1 }],
  nodes: NODES.map((node, index) => ({ nodeId: node.id, q: index * 2, r: 0, clusterId: 'science' })),
};

const ARCS: ResearchArcDefinition[] = [
  {
    id: 'deep_ocean_exploration',
    displayName: 'Deep Ocean Exploration',
    type: 'open',
    progressMode: 'ongoing',
    unlockNodeIds: ['earth_parent'],
    description: 'We learn from oceans.',
    nodeIds: ['earth_parent'],
    knownFindings: [],
  },
];

function makeNode(overrides: Partial<TimedResearchNode>): TimedResearchNode {
  return {
    id: 'node',
    planet: 'earth',
    displayName: 'Node',
    category: 'capability',
    tier: 1,
    durationYears: 10,
    description: 'We study a thing.',
    outcomeSummary: ['A useful outcome.'],
    unlockCondition: 'Available for tests.',
    prerequisites: [],
    spilloverPrerequisites: [],
    effects: [],
    ...overrides,
  };
}

function makeGameStateFake() {
  const isPaused = signal(false);
  const gameYear = signal(2040);
  const completedTechs = signal<string[]>(['earth_parent']);
  const completedResearchYears = signal<Record<string, number>>({ earth_parent: 2039 });
  const activeResearch = signal<ActiveResearchTrack[]>([]);
  const launched = signal(false);
  const pendingFork = signal(null);
  const arcLog = signal({});
  return {
    gameYear: gameYear.asReadonly(),
    completedTechs: completedTechs.asReadonly(),
    completedResearchYears: completedResearchYears.asReadonly(),
    activeResearch: activeResearch.asReadonly(),
    pendingFork: pendingFork.asReadonly(),
    arcLog: arcLog.asReadonly(),
    timelineRevision: () => 0,
    mercuryMissionLaunched: launched,
    isPaused: isPaused.asReadonly(),
    setPaused: (value: boolean) => isPaused.set(value),
  };
}

describe('ResearchHubComponent', () => {
  let gameState: ReturnType<typeof makeGameStateFake>;
  let researchService: Pick<ResearchService, 'canStartTechTrack' | 'startTechTrack' | 'pauseTrack' | 'resumeTrack'>;

  beforeEach(() => {
    TestBed.resetTestingModule();
    gameState = makeGameStateFake();
    researchService = {
      canStartTechTrack: vi.fn(() => true),
      startTechTrack: vi.fn(),
      pauseTrack: vi.fn(),
      resumeTrack: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        {
          provide: DataService,
          useValue: { getResearchLayout: () => LAYOUT, getAllResearchNodes: () => NODES, getAllResearchArcs: () => ARCS },
        },
        { provide: GameStateService, useValue: gameState },
        { provide: TechTreeService, useValue: { canUnlock: (_planetId: string, nodeId: string) => nodeId !== 'earth_parent',
          getResearchGateChecks: () => [] } },
        { provide: ResearchService, useValue: researchService },
        { provide: PlanetUnlockService, useValue: {} },
        ResearchHubFeedbackService,
        { provide: EventBusService, useValue: { researchCompleted$: new Subject<string>(),
          techUnlocked$: new Subject<{ planetId: string; nodeId: string }>() } },
      ],
    });
  });

  function createComponent(): ResearchHubComponent {
    return TestBed.runInInjectionContext(() => new ResearchHubComponent());
  }

  it('defaults to Mercury launch and builds one map tile per layout node', () => {
    const component = createComponent();

    expect(component.selectedEntry()?.node.id).toBe('earth_launch_mercury_mission');
    expect(component.mapNodes()).toHaveLength(NODES.length);
    expect(component.selectedDetailsVm()).toMatchObject({ launchRevision: 0, canStart: false });
    expect(component.entryMap().get('earth_child')?.visibility).toBe('locked');
    gameState.mercuryMissionLaunched.set(true);
    expect(component.entryMap().get('earth_child')?.visibility).toBe('available');
    component.onNodeSelect('earth_launch_mercury_mission');
    expect(component.selectedDetailsVm()).toMatchObject({ statusLabel: 'Launched', launchRevision: null });
  });

  it('lists required and informational paths separately in the selected dossier', () => {
    const component = createComponent();

    component.onNodeSelect('earth_parent');
    expect(component.selectedDetailsVm()?.downstream.map(node => node.id)).toEqual(['earth_child', 'moon_spillover']);
    component.focusNode('mars_transfer_target');
    expect(component.selectedDetailsVm()?.influences).toEqual([
      { id: 'earth_parent', label: 'Parent Research', reason: 'shared tools' },
    ]);
  });

  it('starts, pauses, and resumes through ResearchService only', () => {
    gameState.mercuryMissionLaunched.set(true);
    const component = createComponent();

    component.onStartSelectedNode('earth_child');
    component.onPauseSelectedNode('earth_child');
    component.onResumeSelectedNode('earth_child');

    expect(researchService.startTechTrack).toHaveBeenCalledWith('earth_child', 'earth');
    expect(researchService.pauseTrack).toHaveBeenCalledWith('earth_child');
    expect(researchService.resumeTrack).toHaveBeenCalledWith('earth_child');
  });

  it('does not start, pause, or resume while the game is paused', () => {
    gameState.setPaused(true);
    const component = createComponent();

    component.onStartSelectedNode('earth_child');
    component.onPauseSelectedNode('earth_child');
    component.onResumeSelectedNode('earth_child');

    expect(researchService.startTechTrack).not.toHaveBeenCalled();
    expect(researchService.pauseTrack).not.toHaveBeenCalled();
    expect(researchService.resumeTrack).not.toHaveBeenCalled();
  });

  it('allows close, selection and focus while paused without performing research', () => {
    gameState.setPaused(true);
    const component = createComponent();
    const closed = vi.spyOn(component.closed, 'emit');
    const focused = vi.spyOn(component.focusHandled, 'emit');
    component.onNodeSelect('earth_child');
    expect(component.selectedNodeId()).toBe('earth_child');
    component.focusNode('moon_spillover');
    expect(component.selectedNodeId()).toBe('moon_spillover');
    expect(focused).toHaveBeenCalledOnce();
    component.close();
    expect(closed).toHaveBeenCalledOnce();
    expect(researchService.startTechTrack).not.toHaveBeenCalled();
  });

  it('returns from science records to the selected node without starting research', () => {
    const component = createComponent();
    component.showScienceRecords.set(true);
    component.onNodeSelect('earth_child');
    expect([component.showScienceRecords(), component.selectedNodeId()]).toEqual([false, 'earth_child']);
    expect(researchService.startTechTrack).not.toHaveBeenCalled();
  });
});
