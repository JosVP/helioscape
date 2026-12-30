import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ActiveResearchTrack, ResearchNode } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { RESEARCH_SLOT } from '@app/core/services/game-state/research-state.selectors';
import { ResearchSlotStripComponent } from './research-slot-strip.component';

const NODE: ResearchNode = {
  id: 'earth_advanced_renewables',
  planet: 'earth',
  displayName: 'Advanced Renewables',
  category: 'capability',
  tier: 1,
  durationYears: 10,
  description: 'We improve renewable baseload.',
  outcomeSummary: ['Unlocks a cleaner grid.'],
  unlockCondition: 'Available at start.',
  prerequisites: [],
  spilloverPrerequisites: [],
  effects: [],
  collaborative: true,
};

function makeActive(overrides: Partial<ActiveResearchTrack> = {}): ActiveResearchTrack {
  return {
    trackId: NODE.id,
    planetId: 'earth',
    slotId: RESEARCH_SLOT.id,
    isPaused: false,
    startYear: 2030,
    elapsedBeforeStart: 2,
    ...overrides,
  };
}

describe('ResearchSlotStripComponent', () => {
  const gameYear = signal(2033);
  const activeResearch = signal<ActiveResearchTrack[]>([]);
  const focusRequests = new Subject<{ nodeId?: string }>();

  beforeEach(() => {
    TestBed.resetTestingModule();
    gameYear.set(2033);
    activeResearch.set([]);
    vi.clearAllMocks();

    TestBed.configureTestingModule({
      providers: [
        {
          provide: GameStateService,
          useValue: {
            gameYear: gameYear.asReadonly(),
            activeResearch: activeResearch.asReadonly(),
          },
        },
        { provide: DataService, useValue: { getResearchNode: (id: string) => (id === NODE.id ? NODE : undefined) } },
        { provide: EventBusService, useValue: { researchHubFocusRequested$: focusRequests } },
      ],
    });
  });

  function createComponent(): ResearchSlotStripComponent {
    return TestBed.runInInjectionContext(() => new ResearchSlotStripComponent());
  }

  it('shows the slot as empty when its only project is paused', () => {
    activeResearch.set([makeActive({ slotId: null, isPaused: true })]);
    const component = createComponent();

    expect(component.slotView()).toMatchObject({ activeNodeId: null, progressPercent: 0, etaYear: null });
  });

  it('derives occupied slot progress and ETA from active research', () => {
    activeResearch.set([makeActive()]);
    const component = createComponent();

    const occupied = component.slotView();

    expect(occupied?.activeNodeName).toBe('Advanced Renewables');
    expect(occupied?.progressPercent).toBe(50);
    expect(occupied?.etaYear).toBe(2038);
  });

  it('requests focus on the active node when an occupied slot is clicked', () => {
    activeResearch.set([makeActive()]);
    const nextSpy = vi.spyOn(focusRequests, 'next');
    const component = createComponent();
    component.openHub(component.slotView().activeNodeId);

    expect(nextSpy).toHaveBeenCalledWith({ nodeId: NODE.id });
  });

  it('opens the Research Hub without a node when an empty slot or hub button is clicked', () => {
    const nextSpy = vi.spyOn(focusRequests, 'next');
    const component = createComponent();
    component.openHub(component.slotView().activeNodeId);
    component.openHub();

    expect(nextSpy).toHaveBeenNthCalledWith(1, {});
    expect(nextSpy).toHaveBeenNthCalledWith(2, {});
  });
});