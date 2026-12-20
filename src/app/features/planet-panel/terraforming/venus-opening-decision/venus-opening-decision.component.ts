import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import type { EuropaImpactConfig, JovianExportSourceId, ResourceStore, TerraformingChoiceDefinition } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog.component';

interface ImpactOption {
  readonly choice: TerraformingChoiceDefinition;
  readonly config: EuropaImpactConfig;
  readonly cost: ResourceStore | null;
  readonly blockers: readonly string[];
}

@Component({
  selector: 'app-venus-opening-decision',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ConfirmDialogComponent],
  templateUrl: './venus-opening-decision.component.html',
  styleUrl: './venus-opening-decision.component.scss',
})
export class VenusOpeningDecisionComponent {
  private readonly data = inject(DataService);
  private readonly terraformingService = inject(TerraformingService);

  readonly planetId = input.required<string>();

  readonly selectedMoon = signal<JovianExportSourceId | null>(null);
  readonly openingBlockers = computed(() => this.terraformingService.getVenusOpeningBlockers());
  readonly options = computed<readonly ImpactOption[]>(() =>
    (this.data.getTerraformingPlanet('venus').openingDecision?.choices ?? []).flatMap(choice => {
      const config = choice.europaImpactConfig;
      return config ? [{ choice, config,
        cost: this.terraformingService.getMoonImpactCost(config.moonId),
        blockers: this.terraformingService.getMoonImpactBlockers(config.moonId) }] : [];
    }).sort((left, right) => left.config.costMultiplier - right.config.costMultiplier));
  readonly confirmation = computed(() => {
    const option = this.options().find(item => item.config.moonId === this.selectedMoon());
    const cost = option?.cost;
    if (!option || !cost) return 'Moon redirection costs are unavailable.';
    const resources = [
      cost.commonOre ? `${cost.commonOre} common ore` : '',
      cost.rareMetals ? `${cost.rareMetals} rare metals` : '',
      cost.polarVolatiles ? `${cost.polarVolatiles} polar volatiles` : '',
    ].filter(Boolean).join(', ') || 'no additional Mercury resources';
    return `Sending ${option.choice.name.replace(' Impact', '')} into Venus will destroy it permanently. Any possible life there will be lost. Mercury will queue the remaining redirection components; the ${option.config.redirectionYears}-year journey starts when all arrive. The remaining project costs ${resources}. ${option.config.lifeAssessment}`;
  });

  commitWild(): void {
    this.terraformingService.commitVenusOpeningDecision('wild');
  }

  requestImpact(source: JovianExportSourceId): void {
    const option = this.options().find(item => item.config.moonId === source);
    if (!option?.cost || option.blockers.length > 0) return;
    this.selectedMoon.set(source);
  }

  confirmImpact(): void {
    const source = this.selectedMoon();
    if (source && this.terraformingService.getMoonImpactCost(source)
      && this.terraformingService.getMoonImpactBlockers(source).length === 0) {
      this.terraformingService.commitMoonImpact(source);
    }
    this.selectedMoon.set(null);
  }
}
