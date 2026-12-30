import type {
  JovianExportSourceId, JovianMoonDestinationId, MercuryComponent, MercuryQueueEntry, ResourceStore,
} from '@app/core/models';
import { isImpactMoonUnavailable } from '@app/core/models';
import { EUROPA_REDIRECTION_COMPONENT_IDS, getEuropaRedirectionCost } from '../../systems/terraforming/terraforming-europa';
import { completedInfrastructureFlag } from '../../systems/terraforming/terraforming-infrastructure';
import { remainingControlledWater } from './controlled-water-state.facade';
import { TerminatorPropulsionStateFacade } from './terminator-propulsion-state.facade';
import { getMercuryBuildOrderGroups } from './mercury-build-order.reducer';
import { recordMercurySink } from './mercury-annual-resource-ledger.reducer';
import { activateJovianExportNetwork } from './jovian-moon-state.reducer';
import { controlledWaterSiteBlocker } from '../../systems/terraforming/controlled-water-site-safety';
import { sameMercuryPayment } from '../../models/mercury-payment';

const EXPORT_COMPONENTS = ['ice_extraction_complex', 'mass_driver', 'dyson_energy_relay'];

export abstract class EuropaImpactOrderFacade extends TerminatorPropulsionStateFacade {
  activateJovianExportNetwork(
    source: JovianExportSourceId, destination: JovianMoonDestinationId,
    activationYear: number, extractionRate: number,
  ): boolean {
    const venus = this._terraforming()['venus'];
    if (isImpactMoonUnavailable(source, this._europaImpactMission(), venus?.venusOpeningDecision,
      this._europaState().impacted)) return false;
    if (destination === 'venus' && venus?.venusOpeningDecision !== 'wild') return false;
    const target = this._terraforming()[destination];
    if (controlledWaterSiteBlocker(this.data, this._colonization(), destination)
      || !target?.controlledWater || remainingControlledWater(
      target.waterLevelKm3, target.controlledWater, target.asteroidDeliveries,
    ) <= 0) return false;
    const previous = this._jovianExportNetworks();
    const next = activateJovianExportNetwork(previous, source, destination, activationYear, extractionRate);
    if (next === previous) return false;
    this._jovianExportNetworks.set(next);
    return true;
  }

  commitEuropaImpactOrder(solarDay: number, oceanCoverage: number): boolean {
    return this.commitMoonImpactOrder('europa', solarDay, oceanCoverage);
  }

  commitMoonImpactOrder(source: JovianExportSourceId, solarDay: number, oceanCoverage: number,
    expectedCost?: Readonly<ResourceStore>): boolean {
    const venus = this._terraforming()['venus'];
    const choice = this.data.getTerraformingPlanet('venus').openingDecision?.choices
      .find(item => item.europaImpactConfig?.moonId === source);
    const config = choice?.europaImpactConfig;
    if (!venus || venus.venusOpeningDecision !== null || !choice || !config
      || this._europaImpactMission().status !== 'native'
      || this._jovianExportNetworks()[source].destination !== null
      || source === 'europa'
        && Object.keys(this._colonization().outerWorldResearchOutposts.europa.researchOutpostProjects).length > 0
      || !Number.isFinite(solarDay) || solarDay < config.solarDayEarthDays.min
      || solarDay > config.solarDayEarthDays.max || !Number.isSafeInteger(oceanCoverage)
      || oceanCoverage < config.waterCoveragePercent.min || oceanCoverage > config.waterCoveragePercent.max
      || this.hasMoonExportEquipment(source)) return false;

    const queue = this._mercuryBuildQueue();
    const groups = getMercuryBuildOrderGroups(queue);
    if (queue.length > 0 && groups.length === 0) return false;
    const existing = EUROPA_REDIRECTION_COMPONENT_IDS.map(id => ({
      id,
      queued: queue.filter(entry => entry.targetPlanet === source && entry.componentId === id),
      inTransit: this._mercuryComponentDeliveries()
        .filter(entry => entry.targetPlanet === source && entry.componentId === id),
      complete: this._earthFlags()[completedInfrastructureFlag(source, id)] === true,
    }));
    if (existing.some(item => item.queued.length + item.inTransit.length + Number(item.complete) > 1)
      || groups.some(group => group.entries.some(entry => isMoonRedirection(entry, source)) && group.entries.some(entry =>
        !isMoonRedirection(entry, source) || entry.projectId !== undefined || entry.projectKind !== undefined))) return false;
    const missing = existing.filter(item => item.queued.length === 0 && item.inTransit.length === 0 && !item.complete);
    const allComponents = existing.map(item => this.data.getMercuryComponent(item.id));
    const components = missing.map(item => this.data.getMercuryComponent(item.id));
    if (components.some(component => !this.canOrderImpactComponent(component))) return false;
    const paidCosts = existing.flatMap((item, index) => {
      const component = allComponents[index];
      return item.queued.length + item.inTransit.length + Number(item.complete) === 1 && component
        ? [component.cost] : [];
    });
    const cost = getEuropaRedirectionCost(choice.cost, allComponents.map(component => component?.cost),
      config.costMultiplier, paidCosts, this.getMercuryPaymentMultiplier());
    if (!cost || expectedCost && !sameMercuryPayment(cost, expectedCost)
      || !canPay(this.mercuryAvailableResources(), cost)) return false;
    const ledger = recordMercurySink(this._colonization().annualResourceLedger,
      this.gameYear(), 'oneTimePurchases', cost);

    const orderId = `${source}-impact:${crypto.randomUUID()}`;
    if (queue.some(entry => entry.orderId === orderId)) return false;
    const lockedQueue: MercuryQueueEntry[] = queue.map(entry => isMoonRedirection(entry, source)
      ? { ...entry, orderId: entry.orderId ?? `${source}-impact-existing:${entry.id}`, orderStarted: true }
      : entry);
    const newEntries: MercuryQueueEntry[] = components.flatMap((component, index) => component ? [{
      id: crypto.randomUUID(), componentId: component.id, targetPlanet: source,
      paidCost: index === 0 ? cost : { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      progressYears: 0, totalYears: component.buildTimeYears,
      orderId, orderStarted: true as const,
    }] : []);
    const nextQueue = [...lockedQueue, ...newEntries];
    if (nextQueue.length > 0 && getMercuryBuildOrderGroups(nextQueue).length === 0) return false;
    this._mercuryResources.update(resources => ({
      commonOre: resources.commonOre - cost.commonOre,
      rareMetals: resources.rareMetals - cost.rareMetals,
      polarVolatiles: resources.polarVolatiles - cost.polarVolatiles,
    }));
    this._mercuryBuildQueue.set(nextQueue);
    this._colonization.update(state => ({ ...state, annualResourceLedger: ledger }));
    this._europaState.update(state => ({ ...state, venusSolarDayResult: solarDay,
      venusOceanCoverageResult: oceanCoverage }));
    this._europaImpactMission.update(mission => ({ ...mission, moonId: source }));
    this._terraforming.update(states => ({ ...states, venus: { ...venus,
      venusOpeningDecision: 'europa_impact', crossPlanetFlagsSet: [...new Set([
        ...venus.crossPlanetFlagsSet, 'europa_impact_committed',
        ...(source === 'europa' ? ['venus_hunt_for_life_unresolved'] : []),
      ])] } }));
    return true;
  }

  private hasMoonExportEquipment(source: JovianExportSourceId): boolean {
    return this._mercuryBuildQueue().some(entry => entry.targetPlanet === source
      && EXPORT_COMPONENTS.includes(entry.componentId))
      || this._mercuryComponentDeliveries().some(entry => entry.targetPlanet === source
        && EXPORT_COMPONENTS.includes(entry.componentId))
      || EXPORT_COMPONENTS.some(id => this._earthFlags()[completedInfrastructureFlag(source, id)] === true);
  }

  private canOrderImpactComponent(component: MercuryComponent | undefined): component is MercuryComponent {
    return !!component && !component.projectOnly && Number.isFinite(component.buildTimeYears)
      && component.buildTimeYears > 0 && (component.unlockCondition === null
        || this._completedTechs().includes(component.unlockCondition)
        || this._earthFlags()[component.unlockCondition] === true);
  }
}

function isMoonRedirection(entry: MercuryQueueEntry, source: JovianExportSourceId): boolean {
  return entry.targetPlanet === source
    && EUROPA_REDIRECTION_COMPONENT_IDS.some(id => id === entry.componentId);
}

function canPay(available: Readonly<ResourceStore>, cost: Readonly<ResourceStore>): boolean {
  return available.commonOre >= cost.commonOre && available.rareMetals >= cost.rareMetals
    && available.polarVolatiles >= cost.polarVolatiles;
}
