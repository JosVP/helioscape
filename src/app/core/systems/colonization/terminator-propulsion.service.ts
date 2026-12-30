import { Injectable, inject } from '@angular/core';
import type { ResourceStore } from '../../models/mercury-state.model';
import type { TerminatorPropulsionOrderKind } from '../../models/terminator-propulsion.model';
import { DataService } from '../../services/data.service';
import { EventBusService } from '../../services/event-bus.service';
import { GameStateService } from '../../services/game-state.service';
import { SimulationCommandBoundaryService } from '../simulation-command-boundary.service';
import { SimulationYearCoordinatorService } from '../simulation-year-coordinator.service';
import { SimulationYearOrder } from '../simulation-year-processor';

const FAILURE_EVENT = 'ce_terminator_propulsion_failure';
const COMPONENTS = {
  repair: 'venus_terminator_repair',
  upgrade: 'venus_terminator_robust_upgrade',
} as const;

export interface TerminatorPropulsionOrderQuote {
  readonly cost: Readonly<ResourceStore>;
  readonly paidNow: Readonly<ResourceStore>;
  readonly debt: Readonly<ResourceStore>;
}

@Injectable({ providedIn: 'root' })
export class TerminatorPropulsionService {
  private readonly game = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);
  private readonly commandBoundary = inject(SimulationCommandBoundaryService);

  constructor() {
    inject(SimulationYearCoordinatorService).registerYearProcessor?.({
      id: 'terminator-propulsion',
      order: SimulationYearOrder.TerminatorPropulsion,
      processYear: year => this.processYear(year),
    });
  }

  processYear(year: number): void {
    const occurrenceId = this.game.failDueVenusTerminatorPropulsion(year);
    if (!occurrenceId) return;
    const city = Object.values(this.game.colonization().venus.terminatorCities)[0];
    if (!city) return;
    this.eventBus.cultureEventRequested$.next({
      eventId: FAILURE_EVENT,
      occurrenceId,
      context: { kind: 'settlement', planetId: 'venus', settlementId: city.id, settlementName: city.name },
      priority: true,
    });
  }

  canChoose(cityId: string, kind: TerminatorPropulsionOrderKind): boolean {
    const city = this.game.colonization().venus.terminatorCities[cityId];
    if (!city || city.propulsion.upgraded || !this.getOrderQuote(kind)) return false;
    const orders = city.propulsion.orders;
    if (kind === 'repair') {
      return city.propulsion.failedUnit !== null &&
        !orders.some(order => order.kind === 'repair' && order.stage !== 'complete');
    }
    return city.propulsion.robustResearchCompletedYear !== null &&
      this.game.gameYear() >= city.propulsion.robustResearchCompletedYear &&
      !orders.some(order => order.kind === 'upgrade');
  }

  getOrderQuote(kind: TerminatorPropulsionOrderKind): TerminatorPropulsionOrderQuote | null {
    const component = this.data.getMercuryComponent(COMPONENTS[kind]);
    if (!component) return null;
    const available = this.game.mercuryAvailableResources();
    const cost = this.game.quoteMercuryPayment(component.cost);
    const paidNow = {
      commonOre: Math.min(cost.commonOre, available.commonOre),
      rareMetals: Math.min(cost.rareMetals, available.rareMetals),
      polarVolatiles: Math.min(cost.polarVolatiles, available.polarVolatiles),
    };
    return {
      cost: { ...cost },
      paidNow,
      debt: {
        commonOre: cost.commonOre - paidNow.commonOre,
        rareMetals: cost.rareMetals - paidNow.rareMetals,
        polarVolatiles: cost.polarVolatiles - paidNow.polarVolatiles,
      },
    };
  }

  orderFromCity(cityId: string, kind: TerminatorPropulsionOrderKind): boolean {
    const quote = this.getOrderQuote(kind);
    if (!quote || !this.commandBoundary.synchronize() || !this.canChoose(cityId, kind)) return false;
    return this.game.startTerminatorPropulsionOrder(cityId, kind, crypto.randomUUID(), undefined, quote.cost);
  }

  chooseFromModal(cityId: string, kind: TerminatorPropulsionOrderKind): boolean {
    const quote = this.getOrderQuote(kind);
    if (!quote || !this.canChoose(cityId, kind)) return false;
    return this.game.startTerminatorPropulsionOrder(cityId, kind, crypto.randomUUID(), undefined, quote.cost);
  }
}
