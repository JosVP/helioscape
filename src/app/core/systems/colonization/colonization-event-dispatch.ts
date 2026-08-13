import type { ColonizationSimulationEvent } from '@app/core/models';
import type { EventBusService } from '@app/core/services/event-bus.service';

export function emitColonizationEvent(eventBus: EventBusService,
  event: ColonizationSimulationEvent): void {
  if (event.kind === 'settlers_available') eventBus.settlersAvailable$.next(event);
  if (event.kind === 'development_threshold') eventBus.developmentThresholdReached$.next(event);
  if (event.kind === 'adjacent_region') eventBus.adjacentRegionAvailable$.next(event);
  if (event.kind === 'regional_projection') eventBus.regionalProjectionChanged$.next(event);
  if (event.kind === 'self_sufficiency') eventBus.selfSufficiencyMilestone$.next(event);
  if (event.kind === 'colonization_history') {
    eventBus.colonizationHistoryMilestone$.next(event);
    if (event.cultureEventId) {
      eventBus.cultureEventRequested$.next({ eventId: event.cultureEventId });
    }
  }
}
