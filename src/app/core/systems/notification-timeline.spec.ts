import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { NotificationService } from './notification.service';

describe('campaign-local notification timeline', () => {
  afterEach(() => TestBed.resetTestingModule());
  it('hides old unread notifications synchronously and retains only new-campaign feedback', () => {
    const revision = signal(0);
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: { timelineRevision: revision.asReadonly(), gameYear: () => 2040 } },
      { provide: DataService, useValue: {} },
    ] });
    const bus = TestBed.inject(EventBusService);
    const service = TestBed.inject(NotificationService);
    const event = { kind: 'colonization_history' as const, historyKind: 'first_million' as const,
      transitionId: 'old', planetId: 'mars' as const, settlementId: 'city', settlementName: 'City',
      year: 2040, templateId: 'template', notificationTitle: 'We remember.', cultureEventId: null };
    bus.colonizationHistoryMilestone$.next(event);
    expect(service.unreadNotifications()).toHaveLength(1);
    revision.update(value => value + 1);
    expect(service.unreadNotifications()).toEqual([]);
    bus.colonizationHistoryMilestone$.next({ ...event, transitionId: 'new' });
    TestBed.flushEffects();
    expect(service.unreadNotifications().map(item => item.sourceId)).toEqual(['new']);
  });
});