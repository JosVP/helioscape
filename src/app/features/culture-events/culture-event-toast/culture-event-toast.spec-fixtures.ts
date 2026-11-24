import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import type { CultureEventEntry } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { CultureEventService } from '@app/core/systems/culture-event.service';
import { NotificationService, type SystemNotification } from '@app/core/systems/notification.service';
import { CultureEventToastComponent } from './culture-event-toast.component';

export function makeEntry(eventId = 'ce_001', year = 2040): CultureEventEntry {
  return { eventId, occurrenceId: eventId, context: { kind: 'global' }, queuedAtYear: year, priority: false, wasInterrupted: false };
}
export function setup(initialNotifications: CultureEventEntry[] = [], titleMap: Record<string, string> = {}) {
  const fakeData = { getCultureEvent: vi.fn((id: string) => titleMap[id] ? { title: titleMap[id], choices: [] } : null) };
  const notificationSignal = signal(initialNotifications);
  const fakeCultureEventService = { notificationQueue: notificationSignal.asReadonly(), showEvent: vi.fn(),
    _setNotifications: (value: CultureEventEntry[]) => notificationSignal.set(value) };
  const systemSignal = signal<SystemNotification[]>([]);
  const fakeNotificationService = { unreadNotifications: systemSignal.asReadonly(),
    markRead: vi.fn((id: number) => systemSignal.update(items => items.filter(item => item.id !== id))),
    _setNotifications: (value: SystemNotification[]) => systemSignal.set(value) };
  const revision = signal(0);
  const loop = { scheduleRealTimeTask: (delay: number, callback: () => void) => {
    const timer = setTimeout(callback, delay);
    return () => clearTimeout(timer);
  } };
  TestBed.configureTestingModule({ imports: [CultureEventToastComponent], providers: [
    { provide: DataService, useValue: fakeData },
    { provide: CultureEventService, useValue: fakeCultureEventService },
    { provide: NotificationService, useValue: fakeNotificationService },
    { provide: GameStateService, useValue: { timelineRevision: revision.asReadonly() } },
    { provide: GameLoopService, useValue: loop },
  ] });
  const fixture = TestBed.createComponent(CultureEventToastComponent);
  fixture.detectChanges();
  return { fixture, component: fixture.componentInstance, fakeData, fakeCultureEventService, fakeNotificationService, revision };
}