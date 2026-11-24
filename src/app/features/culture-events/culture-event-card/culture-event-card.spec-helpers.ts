import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import type { CultureEvent, CultureEventAction, CultureEventChoice } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { CultureEventService } from '@app/core/systems/culture-event.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import { CultureEventCardComponent } from './culture-event-card.component';

export function makeEvent(overrides: Partial<CultureEvent> = {}): CultureEvent {
  return { id: 'ce_test', title: 'Test Event', narratorText: 'First paragraph.\n\nSecond paragraph.',
    portrait: '/assets/ai/svg/portraits/ce_test.svg', choices: [], tags: [],
    trigger: { type: 'year_reached', year: 2040 }, priority: false, ...overrides };
}

export function makeChoice(tag: 'naturalist' | 'architect' | '' = ''): CultureEventChoice {
  return { id: 'c1', label: 'Test Choice', tag, effects: [] };
}

export function setup(event: CultureEvent | null = null) {
  const currentEvent = signal(event);
  const visible = signal(event !== null);
  const action = signal<CultureEventAction>({ occurrenceId: event?.id ?? 'ce_test', timelineRevision: 0 });
  const isPausedSignal = signal(false);
  const fakeSvc = {
    currentEvent: currentEvent.asReadonly(), isDisplayingEvent: visible.asReadonly(),
    currentAction: action.asReadonly(),
    _setAction: (value: CultureEventAction) => action.set(value),
    closeCurrentEvent: vi.fn(), applyChoice: vi.fn(),
    _setEvent: (value: CultureEvent | null) => {
      currentEvent.set(value);
      visible.set(value !== null);
    },
  };
  TestBed.configureTestingModule({ imports: [CultureEventCardComponent], providers: [
    { provide: CultureEventService, useValue: fakeSvc },
    { provide: GameStateService, useValue: { isPaused: isPausedSignal.asReadonly(),
      setPaused: vi.fn((paused: boolean) => isPausedSignal.set(paused)) } },
    { provide: TerraformingService, useValue: { getEuropaImpactCommitmentBlockers: () => [] } },
  ] });
  const fixture = TestBed.createComponent(CultureEventCardComponent);
  fixture.detectChanges();
  return { fixture, component: fixture.componentInstance, fakeSvc, isPausedSignal };
}