import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import type { ColonizationPlanetId, TerminatorCityRecord } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { getPreparedTerminatorCapacity } from '@app/core/systems/colonization/colonization-prepared-terminator-capacity';
import { getTerminatorBaseProjectRequirement } from '@app/core/systems/colonization/colonization-terminator-project';
import { TerminatorCommissionService } from '@app/core/systems/colonization/terminator-commission.service';
import { TerminatorPropulsionService } from '@app/core/systems/colonization/terminator-propulsion.service';
import type { TerminatorPropulsionOrderStage } from '@app/core/models/terminator-propulsion.model';
import { formatColonizationCost, formatColonizationPopulation } from './colonization-display';
import { TerminatorRelocationComponent } from './terminator-relocation.component';

@Component({
  selector: 'app-terminator-project-summary',
  standalone: true,
  imports: [TerminatorRelocationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './terminator-project-summary.component.html',
  styleUrl: './terminator-project-summary.component.scss',
})
export class TerminatorProjectSummaryComponent {
  readonly planetId = input.required<ColonizationPlanetId>();
  private readonly game = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly commission = inject(TerminatorCommissionService);
  private readonly propulsionOrders = inject(TerminatorPropulsionService);
  readonly name = signal('');
  readonly status = signal('');
  readonly city = computed<TerminatorCityRecord | null>(() =>
    this.planetId() === 'venus'
      ? Object.values(this.game.colonization().venus.terminatorCities)[0] ?? null : null);
  readonly projects = computed(() => this.planetId() === 'venus'
    ? Object.values(this.game.colonization().venus.terminatorProjects) : []);
  readonly capacity = computed(() => {
    const city = this.city();
    if (!city) return null;
    const definition = this.data.getColonizationContractDefinitions().terminator?.definition ?? null;
    const result = getPreparedTerminatorCapacity({ definition, city, pendingExpansions: [] });
    return result.status === 'ready' ? result.value : null;
  });
  readonly requirement = computed(() => {
    const definition = this.data.getColonizationContractDefinitions().terminator?.definition;
    return definition ? getTerminatorBaseProjectRequirement(definition, this.game.getMercuryPaymentMultiplier()) : null;
  });
  readonly propulsionUpgrade = computed(() => {
    const component = this.data.getMercuryComponent('venus_terminator_robust_upgrade');
    return component ? { ...component, cost: this.game.quoteMercuryPayment(component.cost) } : undefined;
  });
  readonly canUpgrade = computed(() => {
    const city = this.city();
    return city !== null && this.propulsionOrders.canChoose(city.id, 'upgrade');
  });
  readonly totalDebt = computed(() => {
    const orders = this.city()?.propulsion.orders ?? [];
    return orders.reduce((total, order) => ({
      commonOre: total.commonOre + order.debt.commonOre,
      rareMetals: total.rareMetals + order.debt.rareMetals,
      polarVolatiles: total.polarVolatiles + order.debt.polarVolatiles,
    }), { commonOre: 0, rareMetals: 0, polarVolatiles: 0 });
  });
  readonly researchStatus = computed(() => {
    const city = this.city();
    const available = city?.propulsion.robustResearchAvailableYear;
    const completed = city?.propulsion.robustResearchCompletedYear;
    if (available === null || available === undefined) return 'We have not opened robust-propulsion research.';
    return completed === null
      ? `We can research robust propulsion. Completion takes 25 research years.`
      : `We completed robust-propulsion research in year ${completed}.`;
  });
  readonly visible = computed(() => this.planetId() === 'venus');
  readonly formatCost = formatColonizationCost;
  readonly formatPopulation = formatColonizationPopulation;

  onName(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.name.set(event.target.value);
  }

  start(): void {
    const name = this.name().trim();
    if (!name || this.projects().length > 0 || this.city() || !this.requirement()) return;
    const started = this.commission.start(crypto.randomUUID(), crypto.randomUUID(), name);
    this.status.set(started
      ? 'We funded construction. Mercury will fabricate and deliver the required packages.'
      : 'We cannot start construction. Check the name, available Mercury resources and provisional route safety.');
  }

  startUpgrade(): void {
    const city = this.city();
    if (!city || !this.canUpgrade()) return;
    this.status.set(this.propulsionOrders.orderFromCity(city.id, 'upgrade')
      ? 'We ordered the robust-propulsion upgrade. Mercury will fabricate and deliver it.'
      : 'We could not place the upgrade order.');
  }

  orderStageLabel(stage: TerminatorPropulsionOrderStage): string {
    switch (stage) {
      case 'funding': return 'Waiting for debt funding';
      case 'funded': return 'Funded; awaiting earlier work';
      case 'fabricating': return 'Fabricating on Mercury';
      case 'in_transit': return 'In transit to Venus';
      case 'complete': return 'Delivered';
    }
  }
}
