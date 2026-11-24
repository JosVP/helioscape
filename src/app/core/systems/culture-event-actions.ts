import { Injectable, inject } from '@angular/core';
import type { CultureEvent, CultureEventChoice } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from './terraforming.service';

/** Dispatch authored actions only while the retired display still owns its timeline. */
@Injectable({ providedIn: 'root' })
export class CultureEventActions {
  private readonly state = inject(GameStateService);
  private readonly terraforming = inject(TerraformingService);

  apply(event: CultureEvent, choice: CultureEventChoice, isCurrent: () => boolean): void {
    if (!isCurrent()) return;
    if (choice.tag === 'naturalist') this.state.incrementNaturalist();
    if (choice.tag === 'architect') this.state.incrementArchitect();
    if (!isCurrent()) return;
    if (event.id === 'ce_venus_launch_window') {
      if (choice.id === 'ce_vlw_commit') this.terraforming.commitVenusOpeningDecision('europa_impact');
      if (choice.id === 'ce_vlw_pass') this.terraforming.commitVenusOpeningDecision('wild');
      return;
    }
    for (const effect of choice.effects) {
      if (!isCurrent()) return;
      if (effect.type === 'set_venus_spin' && (effect.value === 'wild' || effect.value === 'europa_impact')) {
        this.state.setVenusOpeningDecision(effect.value);
      }
    }
  }

  reveal(eventId: string): void {
    if (['ce_venus_europa_impact', 'ce_venus_europa_impact_occurs', 'ce_europa_impact'].includes(eventId)) {
      this.terraforming.unlockVenusCoolingAfterEuropaImpactReveal();
    }
  }
}