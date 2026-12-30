import { globalCultureEventRequest } from '@app/core/models/culture-event.model';
import { Injectable, inject } from '@angular/core';
import type { PendingPhaseEvent } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { SettingsService } from '@app/core/services/settings.service';
import { TerraformingCostService } from './terraforming-cost.service';
import { TerraformingLookupService } from './terraforming-lookup.service';

@Injectable({ providedIn: 'root' })
export class TerraformingPhaseEventService {
  private readonly gameState = inject(GameStateService);
  private readonly gameLoop = inject(GameLoopService);
  private readonly settings = inject(SettingsService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);
  private readonly lookup = inject(TerraformingLookupService);
  private readonly costs = inject(TerraformingCostService);

  resolvePhaseEvent(planetId: string, responseId: string): void {
    const pending = this.gameState.terraforming()[planetId]?.pendingPhaseEvent;
    const phaseData = pending ? this.lookup.getPhaseData(planetId, pending.phaseId) : null;
    const event = phaseData?.events.find((item) => item.id === pending?.eventId);
    const response = event?.responseOptions.find((item) => item.id === responseId);
    if (!pending || pending.resolvedResponseId !== null || !event || !response) return;

    if (response.availableForFirstYears !== undefined &&
        this.gameState.gameYear() - pending.firedYear > response.availableForFirstYears) {
      return;
    }
    if (response.cost) {
      if (!this.costs.canAffordCost(response.cost)) return;
      if (!this.costs.deductCost(response.cost)) return;
    }
    if (response.timelineExtensionPercent) {
      this.applyEventExtension(planetId, response.timelineExtensionPercent);
    }
    for (const [key, value] of Object.entries(response.stateEffect ?? {})) {
      this.gameState.setTerraformingStateFlag(planetId, key, value);
    }
    this.gameState.resolvePhaseEventNew(planetId, responseId);
  }

  expirePhaseEvent(planetId: string): void {
    const pending = this.gameState.terraforming()[planetId]?.pendingPhaseEvent;
    if (!pending || pending.resolvedResponseId !== null) return;
    this.applyIgnoredOutcome(planetId, pending);
    this.gameState.setPendingPhaseEvent(planetId, null);
  }

  applyPendingDeadlineIfNeeded(planetId: string, year: number): void {
    const pending = this.gameState.terraforming()[planetId]?.pendingPhaseEvent;
    if (pending && pending.resolvedResponseId === null && year >= pending.deadlineYear) {
      this.applyIgnoredOutcome(planetId, pending);
      this.gameState.setPendingPhaseEvent(planetId, null);
    }
  }

  rollPhaseEvent(planetId: string, year: number, progress: number): void {
    const tf = this.gameState.terraforming()[planetId];
    const phaseData = tf ? this.lookup.getPhaseData(planetId, tf.currentPhaseId) : null;
    if (!tf || !phaseData?.events.length) return;

    const candidates = phaseData.events.filter((event) =>
      !tf.firedPhaseEventIds.includes(event.id) &&
      progress >= event.triggerWindowFraction &&
      (event.applicableChoiceIds.includes('all') ||
        event.applicableChoiceIds.some((id) => tf.activeChoiceIds.includes(id))));
    if (!candidates.length) return;

    const guaranteed = candidates.filter((event) => event.triggerMode === 'guaranteed')
      .sort((left, right) => left.triggerWindowFraction - right.triggerWindowFraction ||
        left.id.localeCompare(right.id))[0];
    const weightedEventFired = phaseData.events.some((event) =>
      event.triggerMode !== 'guaranteed' && tf.firedPhaseEventIds.includes(event.id));
    if (!guaranteed && weightedEventFired) return;

    const probability = (phaseData as unknown as { eventTriggerProbability?: number }).eventTriggerProbability ?? 0.65;
    if (!guaranteed && Math.random() >= probability) return;

    const weighted = candidates.filter((event) => event.triggerMode !== 'guaranteed');
    const totalWeight = weighted.reduce((sum, event) => sum + event.triggerWeight, 0);
    let roll = Math.random() * totalWeight;
    const chosen = guaranteed ?? weighted.find((event) => (roll -= event.triggerWeight) <= 0)
      ?? weighted[0];
    if (!chosen) return;

    this.gameState.setPendingPhaseEvent(planetId, {
      eventId: chosen.id,
      phaseId: tf.currentPhaseId,
      firedYear: year,
      deadlineYear: year + chosen.deadlineYears,
      resolvedResponseId: null,
    });
    this.gameState.addFiredPhaseEventId(planetId, chosen.id);
    if (this.settings.pauseOnSubPhaseChoice()) this.gameLoop.pauseFor('phase-choice');

    if (chosen.cultureEventId && this.data.getCultureEvent(chosen.cultureEventId)) {
      this.eventBus.cultureEventRequested$.next(globalCultureEventRequest(chosen.cultureEventId));
    }
  }

  private applyIgnoredOutcome(planetId: string, pending: PendingPhaseEvent): void {
    const eventDef = this.lookup.getPendingEventDefinition(planetId, pending);
    if (!eventDef) return;
    if (eventDef.ignoredEffect.extensionPercent > 0) {
      this.applyEventExtension(planetId, eventDef.ignoredEffect.extensionPercent);
    }
  }

  private applyEventExtension(planetId: string, extensionPercent: number): void {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return;
    this.gameState.updateTerraformingEffectiveDuration(
      planetId,
      tf.effectivePhaseDuration * (1 + extensionPercent / 100),
    );
  }
}
