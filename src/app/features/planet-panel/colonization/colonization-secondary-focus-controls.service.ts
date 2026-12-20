import { Injectable, computed, inject } from '@angular/core';
import type { ColonizationPopulationCostQuote, SettlementFocus } from '@app/core/models';
import type { SettlementFocusDefinition } from '@app/core/models/colonization-focus.model';
import { DataService } from '@app/core/services/data.service';
import { ColonizationService } from '@app/core/systems/colonization.service';
import { ColonizationPanelActionsService } from './colonization-panel-actions.service';
import { ColonizationPanelStateService } from './colonization-panel-state.service';

interface SecondaryFocusControlOption {
  readonly definition: SettlementFocusDefinition;
  readonly quote: ColonizationPopulationCostQuote;
  readonly canActivate: boolean;
}

interface SecondaryFocusControlsRead {
  readonly visible: boolean;
  readonly options: readonly SecondaryFocusControlOption[];
  readonly lockedMessage: string | null;
  readonly currentFocus: string | null;
  readonly assignedPopulation: number | null;
}

@Injectable()
export class ColonizationSecondaryFocusControlsService {
  private readonly state = inject(ColonizationPanelStateService);
  private readonly data = inject(DataService);
  private readonly colonization = inject(ColonizationService);
  private readonly actions = inject(ColonizationPanelActionsService);

  private readonly read = computed<SecondaryFocusControlsRead>(() => {
    const settlement = this.state.settlement();
    if (!settlement || settlement.kind !== 'ordinary') {
      return { visible: false, options: [], lockedMessage: null,
        currentFocus: null, assignedPopulation: null };
    }
    if (settlement.secondaryFocus) {
      const currentFocus = this.data.getColonizationSettlementFocuses()
        .find(focus => focus.id === settlement.secondaryFocus?.focus)?.label ?? null;
      return { visible: false, options: [], lockedMessage: null,
        currentFocus,
        assignedPopulation: settlement.secondaryFocus.assignedPopulation };
    }
    const candidates = this.data.getColonizationSettlementFocuses()
      .filter(focus => focus.id !== settlement.primaryFocus
        && focus.allowedOrdinaryEnvironments.includes(settlement.environment))
      .map(definition => ({ definition, evaluation: this.colonization.evaluateSecondaryFocusActivation(
        settlement.planetId, settlement.id, definition.id) }));
    const options = candidates.flatMap(({ definition, evaluation }) =>
      evaluation.quote && (evaluation.status === 'ready'
        || evaluation.reason === 'insufficient_mercury_resources')
        ? [{ definition, quote: evaluation.quote, canActivate: evaluation.status === 'ready' }]
        : []);
    const lockedMessage = candidates.some(({ evaluation }) =>
      evaluation.status === 'rejected' && evaluation.reason === 'tier_required')
      ? 'We reach Developed before assigning a secondary focus.' : null;
    return { visible: options.length > 0 || lockedMessage !== null,
      options, lockedMessage, currentFocus: null, assignedPopulation: null };
  });

  readonly visible = computed(() => this.read().visible);
  readonly options = computed(() => this.read().options);
  readonly lockedMessage = computed(() => this.read().lockedMessage);
  readonly currentFocus = computed(() => this.read().currentFocus);
  readonly assignedPopulation = computed(() => this.read().assignedPopulation);

  activate(focus: SettlementFocus): void {
    const settlement = this.state.settlement();
    const option = this.options().find(item => item.definition.id === focus);
    if (!settlement || settlement.kind !== 'ordinary' || !option?.canActivate) return;
    const activated = this.colonization.activateSecondaryFocus(settlement.planetId, settlement.id, focus);
    this.actions.actionStatus.set(activated
      ? `We assign ${option.definition.label} as our secondary focus.`
      : 'We cannot activate this focus now; settlement or Mercury resources changed.');
  }
}
