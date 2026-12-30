import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import type { MercuryUpgrade } from '@app/core/services/data.service';
import type { ResourceStore } from '@app/core/models';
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
  readonly hasAnyUpgrade = computed(() => this.upgrades().length > 0);

  isUpgradePurchased(upgradeId: string): boolean {
    return this.sidebarLogic.isUpgradePurchased(upgradeId);
  }

  canBuyUpgrade(upgrade: MercuryUpgrade): boolean {
    return this.sidebarLogic.canBuyUpgrade(upgrade);
  }

  paymentCost(cost: Readonly<ResourceStore>): Readonly<ResourceStore> {
    return this.gameState.quoteMercuryPayment(cost);
  }

  buyUpgrade(upgradeId: string): void {
    this.mercuryUpgrade.buyUpgrade(upgradeId);
  }

}
