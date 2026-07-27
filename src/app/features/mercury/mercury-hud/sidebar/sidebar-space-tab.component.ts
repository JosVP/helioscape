import { TitleCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import type { MercuryComponent } from '@app/core/services/data.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import { MercuryLaunchService } from '@app/core/systems/mercury-launch.service';
import { MercurySidebarLogicService } from './mercury-sidebar-logic.service';

@Component({
  selector: 'app-mercury-sidebar-space-tab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TitleCasePipe],
  templateUrl: './sidebar-space-tab.component.html',
  styleUrl: './sidebar.component.scss',
})
export class MercurySidebarSpaceTabComponent {
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);
  private readonly mercuryBuild = inject(MercuryBuildService);
  private readonly launchService = inject(MercuryLaunchService);
  private readonly sidebarLogic = inject(MercurySidebarLogicService);

  readonly targetPlanet = signal<'mars' | 'venus'>('mars');
  readonly availablePlanets: { id: 'mars' | 'venus'; label: string }[] = [
    { id: 'mars', label: 'Mars' },
    { id: 'venus', label: 'Venus' },
  ];
  readonly components = computed((): MercuryComponent[] => this.data.getAllMercuryComponents());
  readonly mercuryResources = computed(() => this.gameState.mercuryResources());
  readonly mercuryAvailableResources = computed(() => this.gameState.mercuryAvailableResources());
  readonly launchPadCount = computed(() => this.launchService.operationalPadCount());
  readonly shippingThroughputPerYear = computed(() => Math.floor(this.launchService.effectiveShippingThroughput()));

  getComponentIconPath(componentId: string): string {
    return this.sidebarLogic.getComponentIconPath(componentId);
  }

  queueComponent(componentId: string): void {
    this.mercuryBuild.queueComponent(componentId, this.targetPlanet());
  }

  queueBlockReason(component: MercuryComponent): string | null {
    return this.sidebarLogic.queueBlockReason(component, this.targetPlanet());
  }

  componentBuildCount(componentId: string, targetPlanet: string): number {
    return this.mercuryBuild.countQueuedAndBuilt(componentId, targetPlanet);
  }

  componentMaxInstances(componentId: string): number | null {
    return this.data.getMercuryComponent(componentId)?.maxInstances ?? null;
  }

}
