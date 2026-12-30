import { Injectable, computed, inject } from '@angular/core';
import type {
  MercuryAnnualResourceOverview,
  MercuryAnnualResourceOverviewResult,
} from '../models/mercury-resource-overview.model';
import type { ResourceStore } from '../models/mercury-state.model';
import { DataService } from '../services/data.service';
import { GameStateService } from '../services/game-state.service';
import { subtractResourceReservations } from '../services/game-state/mercury-state.selectors';
import { buildColonizationAnnualInput } from './colonization/colonization-annual-input';
import { settleColonizationAnnualEconomy } from './colonization/colonization-annual-economy';
import { settleDysonAnnualFunding } from '../services/game-state/dyson-annual-funding.reducer';
import { buildDysonAllocationSnapshot } from '../services/game-state/dyson-state.selectors';
import { DysonService } from './dyson.service';
import { settleMercuryMiningProduction } from '../services/game-state/mercury-annual-resource-ledger.reducer';
import { applyTerminatorPropulsionFunding } from './colonization/terminator-propulsion.reducer';

const RESOURCES = ['commonOre', 'rareMetals', 'polarVolatiles'] as const;
const ZERO_RESOURCES: ResourceStore = Object.freeze({
  commonOre: 0,
  rareMetals: 0,
  polarVolatiles: 0,
});

@Injectable({ providedIn: 'root' })
export class MercuryAnnualResourceOverviewService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly dyson = inject(DysonService);

  readonly result = computed(() => this.buildOverview());

  private buildOverview(): MercuryAnnualResourceOverviewResult {
    const state = this.gameState;
    const colonization = state.colonization();
    const rates = state.mercuryResourceRates();
    const projectedProduction = settleMercuryMiningProduction(
      rates,
      colonization.annualResourceLedger?.miningProductionRemainder ?? ZERO_RESOURCES,
    ).production;
    const city = Object.values(colonization.venus.terminatorCities)[0];
    const propulsionRepairs = city
      ? applyTerminatorPropulsionFunding(city, projectedProduction).debtPayment : ZERO_RESOURCES;
    const stock = state.mercuryResources();
    const projectedStock = addResources(stock, subtractPayment(projectedProduction, propulsionRepairs));
    const projectedAvailable = subtractResourceReservations(
      projectedStock,
      state.resourceReservations(),
    );
    const year = state.gameYear() + 1;
    const fusionReady = this.data.getTransportUnlockNodeIds('fusion')
      .some((id) => state.completedTechs().includes(id));
    const input = buildColonizationAnnualInput(
      colonization,
      year,
      this.data,
      state.terraforming(),
      projectedStock,
      projectedAvailable,
      fusionReady,
      { planets: state.planets(), venusImpactComplete: state.europaState().impacted },
      state.completedTechs(),
    );
    if (!input) {
      return { status: 'unavailable', reason: 'Annual colony inputs are unavailable.' };
    }

    const colonies = settleColonizationAnnualEconomy(input.query);
    if (colonies.status !== 'ready') {
      return { status: 'unavailable', reason: `Annual colony projection rejected: ${colonies.reason}.` };
    }
    const afterImports = subtractPayment(projectedStock, colonies.payment);
    const afterImportsAvailable = subtractResourceReservations(
      afterImports,
      state.resourceReservations(),
    );
    const dysonMaterials = this.dyson.dysonProductionActive()
      ? this.projectDysonMaterials(afterImports, afterImportsAvailable)
      : ZERO_RESOURCES;
    if (!dysonMaterials) {
      return { status: 'unavailable', reason: 'Annual Dyson funding projection was rejected.' };
    }

    const flow = (resource: keyof ResourceStore) => ({
      stock: stock[resource],
      projectedProduction: projectedProduction[resource],
      propulsionRepairs: propulsionRepairs[resource],
      colonyImports: colonies.payment[resource],
      dysonMaterials: dysonMaterials[resource],
      projectedNet: projectedProduction[resource] - propulsionRepairs[resource]
        - colonies.payment[resource] - dysonMaterials[resource],
    });
    const resources = Object.freeze({
      commonOre: Object.freeze(flow('commonOre')),
      rareMetals: Object.freeze(flow('rareMetals')),
      polarVolatiles: Object.freeze(flow('polarVolatiles')),
    });
    return {
      status: 'ready',
      overview: Object.freeze({
        year, resources: Object.freeze(resources), lastYearActuals: colonization.annualResourceLedger,
      }),
    };
  }

  private projectDysonMaterials(
    resources: ResourceStore,
    availableResources: ResourceStore,
  ): ResourceStore | null {
    const result = settleDysonAnnualFunding({
      paymentMultiplier: this.gameState.getMercuryPaymentMultiplier(),
      requestedPanelCount: Math.max(0, Math.floor(this.dyson.dysonPanelsPerYear())),
      launchCapacity: Math.max(0, Math.floor(this.dyson.dysonLaunchCapacityPerYear())),
      cmeLoss: 0,
      currentPanelCount: this.gameState.dysonPanelCount(),
      currentBacklog: this.gameState.dysonPanelsAwaitingLaunch(),
      requiredAllocatedPanels: buildDysonAllocationSnapshot(
        this.gameState.dysonPanelCount(), this.gameState.terraforming(),
      ).requiredAllocatedPanels,
      tier: this.gameState.dysonPanelTier(),
      resources,
      availableResources,
      replenishmentTargets: this.gameState.mercuryReplenishmentTargets(),
      tuning: this.data.getColonizationContractDefinitions().dysonFunding,
    });
    return result.status === 'ready' ? result.result.payment : null;
  }
}

function addResources(stock: ResourceStore, production: ResourceStore): ResourceStore {
  return {
    commonOre: stock.commonOre + production.commonOre,
    rareMetals: stock.rareMetals + production.rareMetals,
    polarVolatiles: stock.polarVolatiles + production.polarVolatiles,
  };
}

function subtractPayment(stock: ResourceStore, payment: ResourceStore): ResourceStore {
  return {
    commonOre: stock.commonOre - payment.commonOre,
    rareMetals: stock.rareMetals - payment.rareMetals,
    polarVolatiles: stock.polarVolatiles - payment.polarVolatiles,
  };
}
