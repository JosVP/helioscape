import { Injectable, inject } from '@angular/core';
import type {
  CultureEvent, CultureEventChoice, CultureEventChoiceEffect, ReadonlyCultureValue, ResourceStore,
  TechEffect, CultureEventContext,
} from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerminatorPropulsionService } from './colonization/terminator-propulsion.service';
import { TechTreeService } from './tech-tree.service';
import { TerraformingService } from './terraforming.service';

/** Dispatch authored actions only while the retired display still owns its timeline. */
@Injectable({ providedIn: 'root' })
export class CultureEventActions {
  private readonly state = inject(GameStateService);
  private readonly techTree = inject(TechTreeService);
  private readonly terraforming = inject(TerraformingService);
  private readonly terminatorPropulsion = inject(TerminatorPropulsionService);

  getTextVariables(event: CultureEvent,
    context: CultureEventContext): Readonly<Record<string, string>> {
    if (event.id !== 'ce_terminator_propulsion_failure' ||
        context.kind !== 'settlement' || context.planetId !== 'venus') return {};
    const repair = this.terminatorPropulsion.getOrderQuote('repair');
    const upgrade = this.terminatorPropulsion.getOrderQuote('upgrade');
    return {
      ...(repair ? {
        repairCost: formatResourceCost(repair.cost),
        repairPaidNow: formatResourceCost(repair.paidNow),
        repairDebt: formatResourceCost(repair.debt),
      } : {}),
      ...(upgrade ? {
        upgradeCost: formatResourceCost(upgrade.cost),
        upgradePaidNow: formatResourceCost(upgrade.paidNow),
        upgradeDebt: formatResourceCost(upgrade.debt),
      } : {}),
    };
  }

  canApply(event: CultureEvent, choice: CultureEventChoice, context?: CultureEventContext): boolean {
    if (event.id === 'ce_terminator_propulsion_failure') {
      if (context?.kind !== 'settlement' || context.planetId !== 'venus') return false;
      const kind = choice.id === 'ce_tpf_repair' ? 'repair'
        : choice.id === 'ce_tpf_upgrade' ? 'upgrade' : null;
      return kind !== null && this.terminatorPropulsion.canChoose(context.settlementId, kind);
    }
    if (event.id !== 'ce_venus_launch_window' || choice.id !== 'ce_vlw_commit') return true;
    return this.terraforming.getEuropaImpactCost() !== null
      && this.terraforming.getEuropaImpactCommitmentBlockers().length === 0;
  }

  apply(event: CultureEvent, choice: CultureEventChoice, planetId: string,
    isCurrent: () => boolean, context?: CultureEventContext): void {
    if (!isCurrent()) return;
    if (event.id === 'ce_terminator_propulsion_failure') {
      if (context?.kind !== 'settlement') return;
      const kind = choice.id === 'ce_tpf_repair' ? 'repair'
        : choice.id === 'ce_tpf_upgrade' ? 'upgrade' : null;
      if (kind) this.terminatorPropulsion.chooseFromModal(context.settlementId, kind);
      return;
    }
    if (choice.tag === 'naturalist') this.state.incrementNaturalist();
    if (choice.tag === 'architect') this.state.incrementArchitect();
    if (!isCurrent()) return;
    if (event.id === 'ce_venus_launch_window') {
      if (choice.id === 'ce_vlw_commit') this.terraforming.commitVenusOpeningDecision('europa_impact');
      if (choice.id === 'ce_vlw_pass') this.terraforming.commitVenusOpeningDecision('wild');
    }
    for (const effect of choice.effects) {
      if (!isCurrent()) return;
      if (effect.type === 'set_venus_spin') {
        if (event.id !== 'ce_venus_launch_window'
          && (effect.value === 'wild' || effect.value === 'europa_impact')) {
          this.state.setVenusOpeningDecision(effect.value);
        }
        continue;
      }
      this.techTree.applyEffects([toTechEffect(effect)], planetId);
    }
  }

  reveal(eventId: string): void {
    if (['ce_venus_europa_impact', 'ce_venus_europa_impact_occurs', 'ce_europa_impact',
      'ce_venus_moon_impact'].includes(eventId)) {
      this.terraforming.unlockVenusCoolingAfterEuropaImpactReveal();
    }
  }
}

function toTechEffect(effect: Exclude<ReadonlyCultureValue<CultureEventChoiceEffect>,
  { type: 'set_venus_spin' }>): TechEffect {
  if (effect.type !== 'present_fork') return effect;
  return { ...effect, choices: effect.choices.map(choice => ({
    ...choice, effects: choice.effects.map(toTechEffect),
  })) };
}

function formatResourceCost(resources: Readonly<ResourceStore>): string {
  return `${resources.commonOre} common ore, ${resources.rareMetals} rare metals, ` +
    `${resources.polarVolatiles} polar volatiles`;
}