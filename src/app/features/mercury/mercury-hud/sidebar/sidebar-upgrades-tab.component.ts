import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import type { MercuryOverdriveTier, MercuryUpgrade } from '@app/core/services/data.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryUpgradeService } from '@app/core/systems/mercury-upgrade.service';
import { MercurySidebarLogicService } from './mercury-sidebar-logic.service';

@Component({
  selector: 'app-mercury-sidebar-upgrades-tab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sidebar-upgrades-tab.component.html',
  styleUrl: './sidebar.component.scss',
})
export class MercurySidebarUpgradesTabComponent {
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);
  private readonly mercuryUpgrade = inject(MercuryUpgradeService);
  private readonly sidebarLogic = inject(MercurySidebarLogicService);

  readonly upgrades = computed(() => {
    const completedTechs = this.gameState.completedTechs();
    return this.data.getAllMercuryUpgrades().filter(
      (upgrade) => upgrade.unlockCondition === null || completedTechs.includes(upgrade.unlockCondition),
    );
  });
  readonly purchasedUpgrades = computed(() => this.gameState.mercuryPurchasedUpgrades());
  readonly overdriveTiers = computed(() => this.data.getAllMercuryOverdriveTiers());
  readonly overdriveTier = computed(() => this.gameState.mercuryOverdriveTier());
  readonly overdriveResearched = computed(() => this.gameState.completedTechs().includes('overdrive'));
  readonly hasAnyUpgrade = computed(() => this.upgrades().length > 0 || this.overdriveResearched());

  isUpgradePurchased(upgradeId: string): boolean {
    return this.sidebarLogic.isUpgradePurchased(upgradeId);
  }

  canBuyUpgrade(upgrade: MercuryUpgrade): boolean {
    return this.sidebarLogic.canBuyUpgrade(upgrade);
  }

  buyUpgrade(upgradeId: string): void {
    this.mercuryUpgrade.buyUpgrade(upgradeId);
  }

  setOverdriveTier(tier: 0 | 1 | 2): void {
    this.mercuryUpgrade.setOverdriveTier(tier);
  }

  overdrivePenaltyLabel(tier: MercuryOverdriveTier): string {
    return this.sidebarLogic.overdrivePenaltyLabel(tier);
  }
}
