import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { CultureEvent } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { DataService } from '@app/core/services/data.service';
import { CultureEventService } from '@app/core/systems/culture-event.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CultureEventCardComponent } from './culture-event-card.component';

const EVENT: CultureEvent = {
  id: 'lock-test', title: 'Test', narratorText: 'Test', portrait: '', choices: [], tags: [],
  trigger: { type: 'scripted' }, priority: false,
};

describe('CultureEventCardComponent input lock', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.resetTestingModule();
  });

  afterEach(() => vi.useRealTimers());

  it('blocks input for at least 800 ms on each appearance', () => {
    const currentEvent = signal<CultureEvent | null>(EVENT);
    const visible = signal(true);
    TestBed.configureTestingModule({
      imports: [CultureEventCardComponent],
      providers: [
        {
          provide: CultureEventService,
          useValue: {
            currentEvent: currentEvent.asReadonly(),
            currentAction: () => ({ occurrenceId: 'lock-test', timelineRevision: 0 }),
            isDisplayingEvent: visible.asReadonly(),
          },
        },
        { provide: GameStateService, useValue: { setPaused: vi.fn() } },
        { provide: TerraformingService, useValue: { getEuropaImpactCommitmentBlockers: () => [] } },
        { provide: DataService, useValue: {} },
      ],
    });
    const fixture = TestBed.createComponent(CultureEventCardComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.confirmLocked()).toBe(true);
    vi.advanceTimersByTime(800);
    expect(fixture.componentInstance.confirmLocked()).toBe(true);
    vi.advanceTimersByTime(200);
    expect(fixture.componentInstance.confirmLocked()).toBe(false);

    visible.set(false);
    TestBed.flushEffects();
    visible.set(true);
    TestBed.flushEffects();
    expect(fixture.componentInstance.confirmLocked()).toBe(true);
  });
});
