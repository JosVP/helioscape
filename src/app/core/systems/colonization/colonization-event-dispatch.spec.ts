import { describe, expect, it, vi } from 'vitest';
import { EventBusService } from '@app/core/services/event-bus.service';
import { emitColonizationEvent } from './colonization-event-dispatch';

describe('colonization event dispatch', () => {
  it('routes one history milestone to typed and culture-event request streams', () => {
    const bus = new EventBusService();
    const history = vi.spyOn(bus.colonizationHistoryMilestone$, 'next');
    const culture = vi.spyOn(bus.cultureEventRequested$, 'next');
    const event = { kind: 'colonization_history' as const, historyKind: 'first_million' as const,
      transitionId: 'history:mars:first_million:first', planetId: 'mars' as const,
      settlementId: 'elysium', settlementName: 'Elysium', year: 2050,
      templateId: 'mars_first_million', notificationTitle: 'Elysium reached one million',
      cultureEventId: 'ce_mars_first_million' };
    emitColonizationEvent(bus, event);
    expect(history).toHaveBeenCalledOnce();
    expect(history).toHaveBeenCalledWith(event);
    expect(culture).toHaveBeenCalledOnce();
    expect(culture).toHaveBeenCalledWith({ eventId: 'ce_mars_first_million',
      occurrenceId: 'ce_mars_first_million:history:mars:first_million:first',
      context: { kind: 'settlement', planetId: 'mars', settlementId: 'elysium', settlementName: 'Elysium' } });
  });

  it('does not dispatch culture feedback when a history subscriber replaces the timeline', () => {
    const bus = new EventBusService();
    let current = true;
    bus.colonizationHistoryMilestone$.subscribe(() => { current = false; });
    const culture = vi.spyOn(bus.cultureEventRequested$, 'next');
    emitColonizationEvent(bus, { kind: 'colonization_history', historyKind: 'centennial',
      transitionId: 'history:mars:centennial:elysium', planetId: 'mars',
      settlementId: 'elysium', settlementName: 'Elysium', year: 2133,
      templateId: 'mars_centennial', notificationTitle: 'We remember.',
      cultureEventId: 'ce_mars_first_million' }, () => current);
    expect(culture).not.toHaveBeenCalled();
  });
});
