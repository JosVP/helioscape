import type {
  MercuryComponentDelivery, PreparedResearchOutpostCommissionClaim,
  ResourceStore,
} from '@app/core/models';
import { isImpactMoonUnavailable } from '@app/core/models';
import type { SimulationMonthDate } from '../../systems/simulation-month-date';
import { isSimulationDateDue } from '../../systems/simulation-month-date';
import { completeResearchOutpostComponent } from './research-outpost-state.reducer';
import { startResearchOutpostCommissionTransaction } from './research-outpost-commission-state.transaction';
import { TerminatorRelocationStateFacade } from './terminator-relocation-state.facade';
import { getResearchOutpostWorldState, isResearchOutpostPlanetId } from '../../models/colonization-outpost-world';
import { controlledWaterOutpostBlocker } from '../../systems/terraforming/controlled-water-site-safety';
import { sameMercuryPayment } from '../../models/mercury-payment';

/** Root-owned commissioning and delivery mutations for authored research outposts. */
export abstract class ResearchOutpostStateFacade extends TerminatorRelocationStateFacade {
  startResearchOutpostCommission(claim: PreparedResearchOutpostCommissionClaim,
    expectedCost?: Readonly<ResourceStore>): boolean {
    if (isImpactMoonUnavailable(claim.planetId, this._europaImpactMission(),
      this._terraforming()['venus']?.venusOpeningDecision, this._europaState().impacted)) return false;
    const contracts = this.data.getColonizationContractDefinitions();
    const allSites = (contracts.outpostSites ?? []).flatMap(catalog => catalog.sites);
    const site = allSites.find(candidate => candidate.definition.id === claim.siteId);
    if (expectedCost && (!site || !sameMercuryPayment(expectedCost,
      this.quoteMercuryPayment(site.project.commissioning.mercuryCost)))) return false;
    if (site && controlledWaterOutpostBlocker(this.data, site,
      !!this._terraforming()[claim.planetId]?.controlledWater)) return false;
    const result = startResearchOutpostCommissionTransaction({
      paymentMultiplier: this.getMercuryPaymentMultiplier(),
      state: this._colonization(),
      resources: this._mercuryResources(),
      availableResources: this.mercuryAvailableResources(),
      queue: this._mercuryBuildQueue(),
      claim,
      site,
      component: site ? this.data.getMercuryComponent(site.componentId) : undefined,
      allSites,
      completedMilestones: this._completedMilestones(),
      completedTechs: this._completedTechs(),
      identity: this.data.getColonizationShared().identity,
      year: this.gameYear(),
    });
    if (!result.started) return false;
    this.setColonizationState(result.state);
    this._mercuryResources.set(result.resources);
    this._mercuryBuildQueue.set(result.queue);
    return true;
  }

  completeResearchOutpostDelivery(
    delivery: MercuryComponentDelivery,
    date: SimulationMonthDate,
  ): boolean {
    const owned = this._mercuryComponentDeliveries().find(item => sameComponentDelivery(item, delivery));
    if (!delivery.projectId || delivery.projectKind !== 'research_outpost' ||
        !isResearchOutpostPlanetId(delivery.targetPlanet) ||
        !owned || !isSimulationDateDue(
          { year: delivery.arrivalYear, month: delivery.arrivalMonth }, date,
        )) return false;
    const project = getResearchOutpostWorldState(this._colonization(), delivery.targetPlanet)
      .researchOutpostProjects[delivery.projectId];
    if (!project) return false;
    const site = (this.data.getColonizationContractDefinitions().outpostSites ?? [])
      .flatMap(catalog => catalog.sites)
      .find(candidate => candidate.definition.id === project.siteId
        && candidate.definition.planetId === delivery.targetPlanet);
    if (site && controlledWaterOutpostBlocker(this.data, site,
      !!this._terraforming()[delivery.targetPlanet]?.controlledWater)) return false;
    const result = completeResearchOutpostComponent(
      this._colonization(), delivery.projectId, delivery.componentId, date.year, site,
    );
    if (!result.accepted) return false;
    this.setColonizationState(result.state);
    return true;
  }
}

function sameComponentDelivery(left: MercuryComponentDelivery, right: MercuryComponentDelivery): boolean {
  return left.id === right.id && left.componentId === right.componentId &&
    left.targetPlanet === right.targetPlanet && left.launchedYear === right.launchedYear &&
    left.launchedMonth === right.launchedMonth && left.arrivalYear === right.arrivalYear &&
    left.arrivalMonth === right.arrivalMonth && left.projectId === right.projectId &&
    left.projectKind === right.projectKind;
}
