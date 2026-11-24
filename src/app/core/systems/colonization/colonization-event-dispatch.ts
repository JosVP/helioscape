import type { ColonizationSimulationEvent, CultureEventRequest } from '@app/core/models';
import type { EventBusService } from '@app/core/services/event-bus.service';

export function emitColonizationEvent(eventBus: EventBusService,
  event: ColonizationSimulationEvent, isCurrentTimeline: () => boolean = () => true): void {
  if (event.kind === 'settlers_available') eventBus.settlersAvailable$.next(event);
  if (event.kind === 'development_threshold') eventBus.developmentThresholdReached$.next(event);
  if (event.kind === 'adjacent_region') eventBus.adjacentRegionAvailable$.next(event);
  if (event.kind === 'regional_projection') eventBus.regionalProjectionChanged$.next(event);
  if (event.kind === 'self_sufficiency') eventBus.selfSufficiencyMilestone$.next(event);
  if (event.kind === 'colonization_history') {
    eventBus.colonizationHistoryMilestone$.next(event);
    if (event.cultureEventId && isCurrentTimeline()) {
      const request = getColonizationCultureRequest(event);
      if (request) eventBus.cultureEventRequested$.next(request);
    }
  }
}

export function getColonizationCultureRequest(event: ColonizationSimulationEvent): CultureEventRequest | null {
  if (event.kind !== 'colonization_history' || !event.cultureEventId) return null;
  return { eventId: event.cultureEventId, occurrenceId: `${event.cultureEventId}:${event.transitionId}`,
    context: { kind: 'settlement', planetId: event.planetId, settlementId: event.settlementId, settlementName: event.settlementName } };
}
