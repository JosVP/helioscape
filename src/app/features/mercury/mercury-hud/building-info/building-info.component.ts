import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import type { PlacedBuilding } from '@app/core/models';
import type { MercuryBuilding, MercuryMiningLocation } from '@app/core/services/data.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import { MercuryUpgradeService } from '@app/core/systems/mercury-upgrade.service';

@Component({
  selector: 'app-mercury-building-info',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe],
  templateUrl: './building-info.component.html',
  styleUrl: './building-info.component.scss',
})
export class BuildingInfoComponent {
  private readonly data = inject(DataService);
  protected readonly gameState = inject(GameStateService);
  private readonly mercuryBuild = inject(MercuryBuildService);
  private readonly mercuryUpgrade = inject(MercuryUpgradeService);

  /** The static building definition id (MercuryBuilding.id). */
  readonly buildingId = input.required<string>();
  /** The placed-building instance uuid (PlacedBuilding.id). */
  readonly placedId = input.required<string>();
  /** MercurySlot.id for the tile that was clicked — null when the tile has no slot. */
  readonly slotId = input<string | null>(null);

  readonly closed = output<void>();

  readonly building = computed<MercuryBuilding | undefined>(() =>
    this.data.getMercuryBuilding(this.buildingId())
  );

  readonly placed = computed<PlacedBuilding | undefined>(() =>
    this.gameState.mercuryBuildings().find((b) => b.id === this.placedId())
  );

  readonly isRefinery = computed<boolean>(() => (this.building()?.minerCapacity ?? 0) > 0);
  readonly overdriveResearched = computed<boolean>(() =>
    this.gameState.completedTechs().includes('overdrive'));
  readonly overdriveTier = computed<0 | 1 | 2>(() =>
    this.gameState.mercuryBuildingOverdriveTiers()[this.placedId()] ?? 0);
  readonly overdriveTierLabel = computed<string>(() => {
    const tier = this.overdriveTier();
    return tier === 0 ? 'Not installed'
      : this.data.getMercuryOverdriveTier(tier)?.label ?? 'Installed';
  });
  readonly overdriveEvaluation = computed(() =>
    this.mercuryUpgrade.evaluateBuildingOverdrivePurchase(this.placedId()));
  readonly isOverdriveEligible = computed<boolean>(() => {
    const evaluation = this.overdriveEvaluation();
    return evaluation.status === 'ready'
      || (evaluation.reason !== 'unknown_building' && evaluation.reason !== 'ineligible_building');
  });
  readonly overdriveBlocker = computed<string>(() => {
    const evaluation = this.overdriveEvaluation();
    if (evaluation.status === 'ready') return '';
    switch (evaluation.reason) {
      case 'building_not_operational': return 'This building must be operational first.';
      case 'research_required': return 'Research Mercury overdrive to unlock this retrofit.';
      case 'coverage_required':
        return `Requires the ${evaluation.tier.coveragePercent}% Dyson coverage milestone.`;
      case 'insufficient_resources': return 'Insufficient unreserved Mercury resources.';
      case 'maximum_tier': return 'Maximum tier installed.';
      case 'configuration_unavailable': return 'No next overdrive tier is configured.';
      default: return 'This building cannot receive an overdrive retrofit.';
    }
  });

  readonly miningInfo = computed<MercuryMiningLocation | null>(() => {
    const slot = this.slotId();
    if (!slot) return null;
    return this.data.getMercuryMiningLocation(slot) ?? null;
  });

  readonly assignedMiners = computed<number>(
    () => this.gameState.mercuryMiners().assignments[this.slotId() ?? ''] ?? 0
  );

  readonly minerPoolCount = computed<number>(() => this.gameState.mercuryMiners().poolCount);
  readonly minerCapacity = computed<number>(() => this.building()?.minerCapacity ?? 0);
  readonly canAssignMiner = computed<boolean>(() =>
    this.placed()?.status === 'operational'
      && this.minerPoolCount() > 0
      && this.assignedMiners() < this.minerCapacity()
  );

  assignMinerToSlot(): void {
    const slotId = this.slotId();
    if (!slotId) return;
    this.mercuryBuild.assignMiner(slotId);
  }

  unassignMinerFromSlot(): void {
    const slotId = this.slotId();
    if (!slotId) return;
    this.mercuryBuild.unassignMiner(slotId);
  }

  installNextOverdriveTier(expectedTier: 1 | 2): void {
    this.mercuryUpgrade.purchaseBuildingOverdrive(this.placedId(), expectedTier);
  }
}
