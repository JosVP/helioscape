import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CultureEventHistoryEntry } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { CultureEventService } from '@app/core/systems/culture-event.service';
import { NotificationService } from '@app/core/systems/notification.service';
import { BELL_HISTORY_DISPLAY_LIMIT, CultureEventBellComponent } from './culture-event-bell.component';

function history(id: string, resolved: boolean): CultureEventHistoryEntry {
  return { eventId: 'shared', occurrenceId: id, context: { kind: 'settlement', planetId: 'mars',
    settlementId: id, settlementName: id }, year: 2040, resolved };
}

function setup(items: CultureEventHistoryEntry[]) {
  const histories = signal(items);
  TestBed.configureTestingModule({ providers: [
    { provide: DataService, useValue: { getCultureEvent: () => ({ title: '{settlementName}' }) } },
    { provide: GameStateService, useValue: { cultureEventHistory: histories } },
    { provide: CultureEventService, useValue: { showEvent: vi.fn(), notificationQueue: () => [{
      ...history('pending', false), queuedAtYear: 2040, priority: false, wasInterrupted: false }] } },
    { provide: NotificationService, useValue: { unreadNotifications: () => [], markRead: vi.fn() } },
  ] });
  const component = TestBed.runInInjectionContext(() => new CultureEventBellComponent());
  component.onToggleFilter();
  return { component, histories };
}

describe('culture bell resolved history', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('does not duplicate unresolved displayed notifications as read history', () => {
    const { component, histories } = setup([history('resolved', true), history('pending', false)]);
    expect(component.displayedItems().map(item => [item.title, item.read])).toEqual([
      ['pending', false], ['resolved', true],
    ]);
    histories.set([history('resolved', true), history('pending', true)]);
    expect(component.displayedItems().filter(item => item.read).map(item => item.title)).toEqual(['pending', 'resolved']);
  });

  it('filters unresolved history before applying the read-history limit', () => {
    const resolved = Array.from({ length: BELL_HISTORY_DISPLAY_LIMIT + 2 }, (_, index) => history(`read-${index}`, true));
    const unresolved = Array.from({ length: BELL_HISTORY_DISPLAY_LIMIT + 1 }, (_, index) => history(`unresolved-${index}`, false));
    const { component } = setup([...resolved, ...unresolved]);
    const read = component.displayedItems().filter(item => item.read);
    expect(read).toHaveLength(BELL_HISTORY_DISPLAY_LIMIT);
    expect(read[0].title).toBe(`read-${BELL_HISTORY_DISPLAY_LIMIT + 1}`);
    expect(read.at(-1)?.title).toBe('read-2');
  });

  it('keeps the unread badge and dropdown control on an unframed icon', () => {
    setup([]);
    const fixture = TestBed.createComponent(CultureEventBellComponent);
    const changed = vi.fn();
    fixture.componentInstance.dropdownOpenChanged.subscribe(changed);
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('.bell__btn') as HTMLButtonElement;
    expect(button.classList.contains('ui-hexagon')).toBe(false);
    expect(button.querySelector('.bell__badge')?.textContent?.trim()).toBe('1');
    button.click();
    expect(changed).toHaveBeenLastCalledWith(true);
    fixture.componentRef.setInput('dropdownOpen', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.bell__panel')).not.toBeNull();
    button.click();
    expect(changed).toHaveBeenLastCalledWith(false);
  });
});