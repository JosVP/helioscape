import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import type { ResourceStore } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryAnnualResourceOverviewService } from '@app/core/systems/mercury-annual-resource-overview.service';
import { DysonCoverageComponent } from '@app/features/hud/dyson-coverage/dyson-coverage.component';
import { ResearchSlotStripComponent } from '@app/shared/components/research-slot-strip/research-slot-strip.component';

@Component({
  selector: 'app-resource-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, DysonCoverageComponent, ResearchSlotStripComponent],
  templateUrl: './resource-bar.component.html',
  styleUrl: './resource-bar.component.scss',
})
export class ResourceBarComponent {
  private readonly gameState = inject(GameStateService);
  private readonly resourceOverview = inject(MercuryAnnualResourceOverviewService);
  readonly showReservationInputs = input<boolean>(false);
  readonly dysonCoverageOpen = input(false);
  readonly dysonCoverageOpenChanged = output<boolean>();
  readonly resources = computed(() => this.gameState.mercuryResources());
  readonly resourceRates = computed<Readonly<ResourceStore> | null>(() => {
    const result = this.resourceOverview.result();
    if (result.status !== 'ready') return null;
    return {
      commonOre: result.overview.resources.commonOre.projectedProduction,
      rareMetals: result.overview.resources.rareMetals.projectedProduction,
      polarVolatiles: result.overview.resources.polarVolatiles.projectedProduction,
    };
  });
  readonly reservations = computed(() => this.gameState.resourceReservations());
  readonly reservationKeys: ReadonlyArray<{ id: keyof ResourceStore; label: string }> = [
    { id: 'commonOre', label: 'Ore' },
    { id: 'rareMetals', label: 'Metals' },
    { id: 'polarVolatiles', label: 'Vol' },
  ];

  onReservationChange(resource: keyof ResourceStore, event: Event): void {
    this.gameState.setResourceReservation(resource, Number((event.target as HTMLInputElement).value));
  }

  resourceTooltip(resource: keyof ResourceStore, label: string): string {
    const result = this.resourceOverview.result();
    if (result.status !== 'ready') {
      return `${label}\nAnnual projection unavailable: ${result.reason}`;
    }
    const flow = result.overview.resources[resource];
    const actuals = result.overview.lastYearActuals;
    const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
    const signed = flow.projectedNet >= 0 ? `+${number.format(flow.projectedNet)}`
      : number.format(flow.projectedNet);
    const actualNet = actuals ? actuals.miningProduction[resource]
      - actuals.colonyImports[resource] - actuals.settlerTransport[resource]
      - actuals.dysonMaterials[resource] - actuals.oneTimePurchases[resource] : 0;
    const signedActualNet = actualNet >= 0 ? `+${number.format(actualNet)}`
      : number.format(actualNet);
    return [
      `${label} — projected year ${result.overview.year}`,
      `Stock: ${number.format(flow.stock)}`,
      `Annual: +${number.format(flow.projectedProduction)} mining, `
        + `-${number.format(flow.propulsionRepairs)} propulsion repairs, `
        + `-${number.format(flow.colonyImports)} colony imports, `
        + `-${number.format(flow.dysonMaterials)} Dyson materials, net ${signed}`,
      ...(actuals ? [`Last processed year ${actuals.year}: `
        + `+${number.format(actuals.miningProduction[resource])} mining, `
        + `-${number.format(actuals.colonyImports[resource])} colony imports, `
        + `-${number.format(actuals.settlerTransport[resource])} settler transport, `
        + `-${number.format(actuals.dysonMaterials[resource])} Dyson materials, `
        + `-${number.format(actuals.oneTimePurchases[resource])} one-time purchases, `
        + `net ${signedActualNet}`] : ['No processed-year actuals yet.']),
      'One-time purchases are separate from annual flows.',
    ].join('\n');
  }
}
