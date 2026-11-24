import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEntry, setup } from './culture-event-toast.spec-fixtures';

describe('culture occurrence toast contracts', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { TestBed.resetTestingModule(); vi.useRealTimers(); });

  it('renders and opens both same-template settlements, including equal-length queue replacement', () => {
    const { fixture, component, fakeCultureEventService } = setup([], { ce_001: '{settlementName} Comes of Age' });
    const first = { ...makeEntry(), occurrenceId: 'first', context: { kind: 'settlement' as const,
      planetId: 'mars' as const, settlementId: 'aurora', settlementName: 'Aurora' } };
    const second = { ...first, occurrenceId: 'second', context: { ...first.context, settlementId: 'borealis', settlementName: 'Borealis' } };
    fakeCultureEventService._setNotifications([first, second]);
    fixture.detectChanges();
    expect(component._toasts().map(item => item.title)).toEqual(['Aurora Comes of Age', 'Borealis Comes of Age']);
    const toasts = component._toasts();
    toasts.forEach(toast => component.onToastClick(toast));
    expect(fakeCultureEventService.showEvent.mock.calls).toEqual([['first'], ['second']]);
    fakeCultureEventService._setNotifications([first, { ...second, occurrenceId: 'third' }]);
    fixture.detectChanges();
    expect(component._toasts()).toHaveLength(3);
  });

  it('rejects stale toast clicks and cancels previous-campaign callbacks before effects flush', () => {
    const { fixture, component, fakeCultureEventService, revision } = setup([], { ce_001: 'Old' });
    fakeCultureEventService._setNotifications([makeEntry()]);
    fixture.detectChanges();
    const old = component._toasts()[0];
    revision.update(value => value + 1);
    fakeCultureEventService._setNotifications([]);
    component.onToastClick(old);
    expect(fakeCultureEventService.showEvent).not.toHaveBeenCalled();
    vi.advanceTimersByTime(9000);
    expect(component._toasts()).toEqual([]);
  });
});