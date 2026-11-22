import { Injectable, inject } from '@angular/core';
import type {
  MercuryComponent,
  MercuryDestination,
  MercuryDestinationId,
  TerraformingInfrastructureRequirement,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { MoonSystemService } from './moon-system.service';

/** Derives Mercury destination choices from authored terraforming and bio requirements. */
@Injectable({ providedIn: 'root' })
export class MercuryLogisticsCatalogService {
  private readonly data = inject(DataService);
  private readonly moons = inject(MoonSystemService);

  getEligibleDestinations(): MercuryDestination[] {
    return this.data.getAllMercuryDestinations()
      .filter((destination) => this.getEligibleComponents(destination.id).length > 0);
  }

  getEligibleComponents(destinationId: MercuryDestinationId): MercuryComponent[] {
    if (this.moons.isDestroyed(destinationId)) return [];
    const destination = this.data.getMercuryDestination(destinationId);
    if (!destination) return [];
    const requiredIds = this.collectRequiredComponentIds(destination);
    return this.data.getAllMercuryComponents()
      .filter((component) => requiredIds.has(component.id));
  }

  private collectRequiredComponentIds(destination: MercuryDestination): Set<string> {
    const required = new Set<string>();
    const aliases = new Set(destination.requirementAliases ?? []);
    for (const requirement of this.allTerraformingRequirements()) {
      if (requirement.targetId === destination.id || aliases.has(requirement.targetId)) {
        required.add(requirement.componentId);
      }
    }
    for (const phase of this.data.getBioPhases(destination.id)) {
      phase.requiresComponents.forEach((componentId) => required.add(componentId));
    }
    return required;
  }

  private allTerraformingRequirements(): TerraformingInfrastructureRequirement[] {
    return this.data.getAllTerraformingPlanets().flatMap((planet) => [
      ...(planet.openingDecision?.choices ?? []),
      ...planet.phases.flatMap((phase) => phase.choices),
      ...planet.alwaysAvailable,
    ]).flatMap((action) => action.requiredInfrastructure ?? []);
  }
}
