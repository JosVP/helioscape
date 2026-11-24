import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  makeCultureEvent,
  setup,
} from './culture-event.service.spec-helpers';

describe('CultureEventService terraforming ordering', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('keeps canonical completion requests in chronological FIFO order', () => {
    const events = ['ce_phase_1', 'ce_phase_2'].map((id) => makeCultureEvent({
      id,
      priority: true,
      presentation: 'modal',
      trigger: { type: 'scripted' },
    }));
    const { gameState, eventBus } = setup({}, events);

    eventBus.cultureEventRequested$.next({ eventId: 'ce_phase_1', occurrenceId: 'ce_phase_1', context: { kind: 'global' } });
    eventBus.cultureEventRequested$.next({ eventId: 'ce_phase_2', occurrenceId: 'ce_phase_2', context: { kind: 'global' } });

    expect(gameState.cultureEventQueue().map(({ eventId }) => eventId))
      .toEqual(['ce_phase_1', 'ce_phase_2']);
    expect(gameState.addPriorityEvent).not.toHaveBeenCalled();
  });

  it('suppresses a legacy numeric event when phase data defines a canonical event', () => {
    const legacy = makeCultureEvent({
      id: 'ce_venus_phase_2_legacy',
      priority: true,
      trigger: { type: 'terraforming_phase_complete', planet: 'venus', phase: 2 },
    });
    const { data, eventBus, gameState } = setup({}, [legacy]);
    Object.assign(data, {
      getTerraformingPlanet: vi.fn(() => ({
        phases: [{ order: 2, completionCultureEventId: 'ce_venus_phase_2_complete' }],
      })),
    });

    eventBus.terraformingPhaseCompleted$.next({ planetId: 'venus', phase: 2 });

    expect(gameState.addPriorityEvent).not.toHaveBeenCalled();
    expect(gameState.addToEventQueue).not.toHaveBeenCalled();
  });
});
