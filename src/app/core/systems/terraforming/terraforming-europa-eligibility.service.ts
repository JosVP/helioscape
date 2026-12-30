import { Injectable, inject } from '@angular/core';
import type { ResourceStore, TerraformingChoiceDefinition } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { LogisticsService } from '../logistics.service';
import { MercuryBuildService } from '../mercury-build.service';
import { TerraformingRequirementService } from './terraforming-requirement.service';
import { EUROPA_REDIRECTION_COMPONENT_IDS, getEuropaRedirectionCost } from './terraforming-europa';
import { getMercuryBuildOrderGroups } from '@app/core/services/game-state/mercury-build-order.reducer';

@Injectable({ providedIn: 'root' })
export class TerraformingEuropaEligibilityService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly debug = inject(DebugService);
  private readonly logistics = inject(LogisticsService);
  private readonly mercuryBuild = inject(MercuryBuildService);
  private readonly requirements = inject(TerraformingRequirementService);

  getImpactBlockers(choice: TerraformingChoiceDefinition | undefined): string[] {
    if (!choice) return ['Europa impact data missing'];
    const config = choice.europaImpactConfig;
    if (!config) return ['Moon impact data missing'];
    const source = config.moonId;
    const label = source[0].toUpperCase() + source.slice(1);
    const blockers = this.requirements.getNonInfrastructureChoiceBlockers('venus', choice);
    const venus = this.gameState.terraforming()['venus'];
    if (!venus || venus.venusOpeningDecision !== null || this.gameState.europaImpactMission().status !== 'native') {
      blockers.push('Venus opening decision is no longer available');
    }
    if (this.gameState.jovianExportNetworks()[source].destination !== null) {
      blockers.push(`${label} already exports water`);
    }
    if (source === 'europa'
      && Object.keys(this.gameState.colonization().outerWorldResearchOutposts.europa.researchOutpostProjects).length > 0) {
      blockers.push('Europa has an existing research outpost order');
    }
    const exportComponents = ['ice_extraction_complex', 'mass_driver', 'dyson_energy_relay'];
    const queued = this.gameState.mercuryBuildQueue().some(entry =>
      entry.targetPlanet === source && exportComponents.includes(entry.componentId));
    const inTransit = this.gameState.mercuryComponentDeliveries().some(delivery =>
      delivery.targetPlanet === source && exportComponents.includes(delivery.componentId));
    if (queued || inTransit || exportComponents.some(id => this.logistics.isOperational(source, id))) {
      blockers.push(`${label} water-export equipment has already been ordered`);
    }
    const queue = this.gameState.mercuryBuildQueue();
    const groups = getMercuryBuildOrderGroups(queue);
    const isRedirection = (componentId: string): boolean =>
      EUROPA_REDIRECTION_COMPONENT_IDS.some(id => id === componentId);
    if (queue.length > 0 && groups.length === 0 || groups.some(group =>
      group.entries.some(entry => entry.targetPlanet === source && isRedirection(entry.componentId))
      && group.entries.some(entry => entry.targetPlanet !== source || !isRedirection(entry.componentId)
        || entry.projectId !== undefined || entry.projectKind !== undefined))) {
      blockers.push('An existing redirection order cannot be committed safely');
    }
    if (!this.hasOperationalMassDriver()) blockers.unshift('Requires an operational Mercury mass driver');
    const components = EUROPA_REDIRECTION_COMPONENT_IDS.map(id => this.data.getMercuryComponent(id));
    if (components.some(component => component && this.mercuryBuild.countQueuedAndBuilt(component.id, source) === 0
      && (component.projectOnly || component.unlockCondition !== null
      && !this.gameState.completedTechs().includes(component.unlockCondition)
      && !this.gameState.earthFlags()[component.unlockCondition]))) {
      blockers.push('A required redirection component is not unlocked');
    }
    if (components.some(component => !component)) {
      blockers.push('Required redirection component data is missing');
    } else if (!this.getImpactCost(choice)) {
      blockers.push('Impact cost has unsupported or invalid charges');
    } else if (!this.canFundImpact(choice)) {
      blockers.push('Insufficient Mercury resources for impact and redirection components');
    }
    return blockers;
  }

  getImpactCost(choice: TerraformingChoiceDefinition | undefined): ResourceStore | null {
    const config = choice?.europaImpactConfig;
    if (!choice || !config) return null;
    const counts = EUROPA_REDIRECTION_COMPONENT_IDS.map(id =>
      this.mercuryBuild.countQueuedAndBuilt(id, config.moonId));
    if (counts.some(count => count > 1)) return null;
    const costs = EUROPA_REDIRECTION_COMPONENT_IDS.map(id => this.data.getMercuryComponent(id)?.cost);
    const paid = costs.filter((cost, index): cost is ResourceStore => counts[index] === 1 && cost !== undefined);
    return getEuropaRedirectionCost(choice.cost, costs, config.costMultiplier, paid,
      this.gameState.getMercuryPaymentMultiplier());
  }

  private canFundImpact(choice: TerraformingChoiceDefinition): boolean {
    const cost = this.getImpactCost(choice);
    if (!cost) return false;
    const available = this.gameState.mercuryAvailableResources();
    return available.commonOre >= cost.commonOre && available.rareMetals >= cost.rareMetals
      && available.polarVolatiles >= cost.polarVolatiles;
  }

  hasOperationalMassDriver(): boolean {
    return this.debug.mercuryBaseAvailable() ||
      this.gameState.mercuryBuildings().some(building =>
        building.buildingId === 'mass_driver' && building.status === 'operational');
  }
}
