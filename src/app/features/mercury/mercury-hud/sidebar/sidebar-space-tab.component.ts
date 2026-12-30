import { ChangeDetectionStrategy, Component, computed, effect, inject, untracked } from '@angular/core';
import type { MercuryComponent, MercuryDestinationId } from '@app/core/models';
import type { ResourceStore } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import { MercuryLaunchService } from '@app/core/systems/mercury-launch.service';
import { MercuryLogisticsCatalogService } from '@app/core/systems/mercury-logistics-catalog.service';
import { MercurySidebarLogicService } from './mercury-sidebar-logic.service';

@Component({
  selector: 'app-mercury-sidebar-space-tab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sidebar-space-tab.component.html',
  styleUrl: './sidebar.component.scss',
})
export class MercurySidebarSpaceTabComponent {
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);
  private readonly mercuryBuild = inject(MercuryBuildService);
  private readonly launchService = inject(MercuryLaunchService);
  private readonly logisticsCatalog = inject(MercuryLogisticsCatalogService);
  private readonly sidebarLogic = inject(MercurySidebarLogicService);

  readonly targetDestination = this.gameState.mercurySelectedDestination;
  readonly availableDestinations = computed(() => this.logisticsCatalog.getEligibleDestinations());
  readonly targetName = computed(() => this.data
    .getMercuryDestination(this.targetDestination() ?? '')?.displayName ?? 'destination');
  readonly components = computed((): MercuryComponent[] => {
    const destination = this.targetDestination();
    return destination ? this.logisticsCatalog.getEligibleComponents(destination) : [];
  });
  readonly mercuryResources = computed(() => this.gameState.mercuryResources());
  readonly mercuryAvailableResources = computed(() => this.gameState.mercuryAvailableResources());
  readonly launchPadCount = computed(() => this.launchService.operationalPadCount());
  readonly shippingThroughputPerYear = computed(() =>
    Math.floor(this.launchService.effectiveShippingThroughput()));

  constructor() {
    effect(() => {
      const destination = this.targetDestination();
      const available = this.availableDestinations();
      if (destination && !available.some((item) => item.id === destination)) {
        untracked(() => this.gameState.setMercurySelectedDestination(null));
      }
    });
  }

  getComponentIconPath(componentId: string): string {
    return this.sidebarLogic.getComponentIconPath(componentId);
  }

  paymentCost(cost: Readonly<ResourceStore>): Readonly<ResourceStore> {
    return this.gameState.quoteMercuryPayment(cost);
  }

  queueComponent(componentId: string): void {
    const destination = this.targetDestination();
    if (destination) this.mercuryBuild.queueComponent(componentId, destination);
  }

  queueBlockReason(component: MercuryComponent): string | null {
    const destination = this.targetDestination();
    return destination
      ? this.sidebarLogic.queueBlockReason(component, destination)
      : 'Select a destination';
  }

  componentBuildCount(componentId: string, destination: MercuryDestinationId): number {
    return this.mercuryBuild.countQueuedAndBuilt(componentId, destination);
  }

  componentMaxInstances(componentId: string): number | null {
    return this.data.getMercuryComponent(componentId)?.maxInstances ?? null;
  }

  selectDestination(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    const destination = this.availableDestinations().find((item) => item.id === value)?.id ?? null;
    this.gameState.setMercurySelectedDestination(destination);
  }
}
