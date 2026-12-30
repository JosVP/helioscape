import { globalCultureEventRequest } from '@app/core/models/culture-event.model';
import { inject, Injectable } from '@angular/core';
import type { TechEffect } from '@app/core/models';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from './terraforming.service';

export type TechUnlockCallback = (planetId: string, nodeId: string) => void;

/** Dispatches individual tech effects to owning state/system boundaries. */
@Injectable({ providedIn: 'root' })
export class TechEffectService {
  private readonly gameState = inject(GameStateService);
  private readonly eventBus = inject(EventBusService);
  private readonly terraforming = inject(TerraformingService);

  apply(effect: TechEffect, planetId: string, unlock: TechUnlockCallback,
    processingYear: number): void {
    switch (effect.type) {
      case 'unlock_tech':
        unlock(planetId, effect.target);
        break;
      case 'emit_event': {
        const request = { ...globalCultureEventRequest(effect.eventId), queuedAtYear: processingYear };
        this.gameState.addToEventQueue({ ...request, priority: false, wasInterrupted: false });
        this.eventBus.cultureEventRequested$.next(request);
        break;
      }
      case 'apply_terraforming_choice':
        this.terraforming.applyChoice(effect.planet, effect.choiceId, undefined, processingYear);
        break;
      case 'tag_decision':
        if (effect.tag === 'naturalist') this.gameState.incrementNaturalist();
        else this.gameState.incrementArchitect();
        break;
      case 'apply_colonist_bonus':
        this.gameState.setColonistBonus(
          effect.bonus === 'dense_living' ? 'denseLiving' : 'openEnvironment', true);
        break;
      case 'set_flag':
        this.gameState.setEarthFlag(effect.flag, true);
        break;
      case 'complete_terminator_propulsion_research':
        this.gameState.completeVenusTerminatorPropulsionResearch(processingYear);
        break;
      case 'spillover_unlock':
        unlock(effect.targetPlanet, effect.targetTech);
        break;
      case 'present_fork':
        break;
    }
  }
}
