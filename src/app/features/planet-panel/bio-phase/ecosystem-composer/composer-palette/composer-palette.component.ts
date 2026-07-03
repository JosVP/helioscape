import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import type { CompositionSlot, Organism, OrganismTier } from '@app/core/models';
import type { PhysicalConditionTargets } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import { BioPhaseService } from '@app/core/systems/bio-phase.service';

export interface OrganismCardVM {
  organism: Organism;
  toleranceMatch: 'viable' | 'marginal' | 'out-of-tolerance';
  toleranceSummary: string;
  stabilityContributionPct: number;
}

const ALL_TIERS: OrganismTier[] = [
  'producer',
  'decomposer',
  'consumer_herbivore',
  'consumer_omnivore',
  'apex',
];

const TIER_LABELS: Record<OrganismTier, string> = {
  producer: 'Producers',
  decomposer: 'Decomposers',
  consumer_herbivore: 'Herbivores',
  consumer_omnivore: 'Omnivores',
  apex: 'Apex Predators',
};

function computeTierMatch(
  organism: Organism,
  conditions: PhysicalConditionTargets | null,
): OrganismCardVM['toleranceMatch'] {
  if (!conditions) return 'marginal';
  const t = organism.tolerances;
  const tempOk =
    conditions.temperatureCelsius >= t.temperatureCelsiusMin &&
    conditions.temperatureCelsius <= t.temperatureCelsiusMax;
  const pressOk = conditions.pressureAtm >= t.pressureAtmMin;
  const o2Ok = conditions.o2Percent >= t.o2PercentMin;
  const moistOk = !t.moistureRequired || conditions.oceanCoveragePercent >= 1;
  const failCount = [tempOk, pressOk, o2Ok, moistOk].filter((v) => !v).length;
  if (failCount === 0) return 'viable';
  if (failCount <= 1) return 'marginal';
  return 'out-of-tolerance';
}

function formatToleranceSummary(organism: Organism): string {
  const t = organism.tolerances;
  return `${t.temperatureCelsiusMin}°C – ${t.temperatureCelsiusMax}°C · ≥${t.pressureAtmMin} atm`;
}

@Component({
  selector: 'app-composer-palette',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './composer-palette.component.html',
  styleUrl: './composer-palette.component.scss',
})
export class ComposerPaletteComponent {
  readonly planetId = input.required<string>();
  /** When null, show all tiers with headers. When set, filter to that tier only. */
  readonly selectedSlot = input<CompositionSlot | null>(null);

  readonly organismAssigned = output<{ slotId: string; organismId: string }>();

  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly terraformingService = inject(TerraformingService);
  private readonly bioPhaseService = inject(BioPhaseService);

  private readonly conditions = computed(() =>
    this.terraformingService.getConditions(this.planetId(), this.gameState.gameYear()),
  );

  /** Grouped organism VMs: if slot selected, only that tier; otherwise all tiers. */
  readonly tierGroups = computed<{ tier: OrganismTier; label: string; cards: OrganismCardVM[] }[]>(
    () => {
      const slot = this.selectedSlot();
      const tiersToShow: OrganismTier[] = slot ? [slot.tier] : ALL_TIERS;
      const conds = this.conditions();

      return tiersToShow
        .map((tier) => {
          const organisms = this.bioPhaseService.getAvailableOrganisms(this.planetId(), tier);
          return {
            tier,
            label: TIER_LABELS[tier],
            cards: organisms.map(
              (o): OrganismCardVM => ({
                organism: o,
                toleranceMatch: computeTierMatch(o, conds),
                toleranceSummary: formatToleranceSummary(o),
                stabilityContributionPct: Math.round(o.stabilityContribution * 100),
              }),
            ),
          };
        })
        .filter((g) => g.cards.length > 0);
    },
  );

  onOrganismClick(card: OrganismCardVM): void {
    const slot = this.selectedSlot();
    if (!slot) return;
    this.organismAssigned.emit({ slotId: slot.id, organismId: card.organism.id });
  }
}
