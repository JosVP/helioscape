import { Injectable, Injector, inject } from '@angular/core';
import type {
  AlwaysAvailableOption,
  ResourceStore,
  TerraformingChoiceDefinition,
  TerraformingInfrastructureRequirement,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from '../mercury-build.service';
import { completedInfrastructureFlag } from './terraforming-infrastructure';
import { TerraformingLookupService } from './terraforming-lookup.service';

@Injectable({ providedIn: 'root' })
export class TerraformingRequirementService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly injector = inject(Injector);
  private readonly lookup = inject(TerraformingLookupService);

  getChoiceBlockers(planetId: string, choice: TerraformingChoiceDefinition): string[] {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return ['Terraforming state not initialised'];
    const blockers: string[] = [];
    const completedActions = this.collectCompletedActions();
    const flags = this.lookup.collectAllCrossPlanetFlags();

    for (const actionId of choice.prerequisiteActionIds ?? []) {
      if (!completedActions.has(actionId)) blockers.push(`Complete action: ${actionId}`);
    }
    for (const flag of choice.prerequisiteCrossFlags ?? []) {
      if (!flags.has(flag)) blockers.push(this.describeFlag(flag));
    }
    if (choice.availableFromYear !== undefined && this.gameState.gameYear() < choice.availableFromYear) {
      blockers.push(`Available from year ${choice.availableFromYear}`);
    }
    blockers.push(...this.infrastructureBlockers(choice.requiredInfrastructure ?? []));
    return blockers;
  }

  getOptionBlockers(planetId: string, option: AlwaysAvailableOption): string[] {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return ['Terraforming state not initialised'];
    const flags = this.lookup.collectAllCrossPlanetFlags();
    const blockers: string[] = [];
    for (const phaseId of option.prerequisitePhaseIds ?? []) {
      if (!tf.completedPhaseIds.includes(phaseId)) blockers.push(`Complete phase: ${phaseId}`);
    }
    for (const choiceId of option.prerequisiteChoiceIds ?? []) {
      if (!tf.activeChoiceIds.includes(choiceId)) blockers.push(`Complete choice: ${choiceId}`);
    }
    for (const flag of option.prerequisiteCrossFlags ?? []) {
      if (!flags.has(flag)) blockers.push(this.describeFlag(flag));
    }
    if (option.effect.startsWith('relocate_icy_moon_to_') && !this.findAvailableIcyMoon()) {
      blockers.push('No uncommitted icy moon remains');
    }
    blockers.push(...this.infrastructureBlockers(option.requiredInfrastructure ?? []));
    return blockers;
  }

  ensureChoiceInfrastructure(choice: TerraformingChoiceDefinition): boolean {
    return this.ensureInfrastructure(choice.requiredInfrastructure ?? []);
  }

  ensureOptionInfrastructure(option: AlwaysAvailableOption): boolean {
    return this.ensureInfrastructure(option.requiredInfrastructure ?? []);
  }

  hasNonInfrastructureChoiceBlockers(planetId: string, choice: TerraformingChoiceDefinition): boolean {
    const infrastructure = new Set(this.infrastructureBlockers(choice.requiredInfrastructure ?? []));
    return this.getChoiceBlockers(planetId, choice).some((blocker) => !infrastructure.has(blocker));
  }

  hasNonInfrastructureOptionBlockers(planetId: string, option: AlwaysAvailableOption): boolean {
    const infrastructure = new Set(this.infrastructureBlockers(option.requiredInfrastructure ?? []));
    return this.getOptionBlockers(planetId, option).some((blocker) => !infrastructure.has(blocker));
  }

  private ensureInfrastructure(requirements: readonly TerraformingInfrastructureRequirement[]): boolean {
    if (requirements.length === 0) return true;
    const mercuryBuild = this.injector.get(MercuryBuildService);
    let allComplete = true;
    for (const requirement of requirements) {
      if (this.isInfrastructureComplete(requirement)) continue;
      allComplete = false;
      const queued = mercuryBuild.countQueuedAndBuilt(
        requirement.componentId,
        requirement.targetId,
      );
      if (queued < (requirement.count ?? 1)) {
        mercuryBuild.queueComponent(requirement.componentId, requirement.targetId);
      }
    }
    return allComplete;
  }

  private infrastructureBlockers(
    requirements: readonly TerraformingInfrastructureRequirement[],
  ): string[] {
    return requirements.flatMap((requirement) => {
      if (this.isInfrastructureComplete(requirement)) return [];
      const queued = this.gameState.mercuryBuildQueue().some(
        (entry) =>
          entry.componentId === requirement.componentId &&
          entry.targetPlanet === requirement.targetId,
      );
      const component = this.data.getMercuryComponent(requirement.componentId);
      const label = component?.displayName ?? requirement.componentId;
      const status = queued
        ? 'building on Mercury'
        : this.getInfrastructureQueueStatus(component?.cost);
      return [`Requires ${label} for ${requirement.targetId} (${status})`];
    });
  }

  private isInfrastructureComplete(requirement: TerraformingInfrastructureRequirement): boolean {
    return this.gameState.earthFlags()[
      completedInfrastructureFlag(requirement.targetId, requirement.componentId)
    ] === true;
  }

  private getInfrastructureQueueStatus(
    cost: ResourceStore | undefined,
  ): string {
    if (!cost) return 'component definition missing';
    const available = this.gameState.mercuryAvailableResources();
    const missing: string[] = [];
    if (available.commonOre < cost.commonOre) {
      missing.push(`${cost.commonOre - available.commonOre} ore`);
    }
    if (available.rareMetals < cost.rareMetals) {
      missing.push(`${cost.rareMetals - available.rareMetals} rare metals`);
    }
    if (available.polarVolatiles < cost.polarVolatiles) {
      missing.push(`${cost.polarVolatiles - available.polarVolatiles} volatiles`);
    }
    return missing.length > 0
      ? `Mercury build lacks ${missing.join(', ')}`
      : 'click Commit to queue on Mercury';
  }

  private collectCompletedActions(): Set<string> {
    const actions = new Set<string>();
    for (const tf of Object.values(this.gameState.terraforming())) {
      tf.activeChoiceIds.forEach((id) => actions.add(id));
      tf.activeAlwaysAvailableIds.forEach((id) => actions.add(id));
    }
    return actions;
  }

  findAvailableIcyMoon(): 'europa' | 'ganymede' | 'callisto' | null {
    const flags = this.lookup.collectAllCrossPlanetFlags();
    for (const moonId of ['ganymede', 'callisto', 'europa'] as const) {
      if (moonId === 'europa' && this.gameState.europaState().missionAuthorised) continue;
      if (!flags.has(`moon_relocated_${moonId}`)) return moonId;
    }
    return null;
  }

  private describeFlag(flag: string): string {
    const labels: Readonly<Record<string, string>> = {
      venus_nitrogen_surplus_available: 'Venus must first create an exportable nitrogen surplus',
      venus_nitrogen_export_active: 'Open the nitrogen export route on Venus first',
      moon_captured_mars_orbit: 'Relocate an icy moon to Mars first',
      moon_captured_venus_orbit: 'Relocate an icy moon to Venus first',
    };
    return labels[flag] ?? `Required action flag not set: ${flag}`;
  }
}
