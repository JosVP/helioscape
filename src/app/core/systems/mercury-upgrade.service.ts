import { Injectable, inject } from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { timelineYearEffect } from '@app/core/services/game-state/timeline-year-effect';

@Injectable({ providedIn: 'root' })
export class MercuryUpgradeService {
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);

  constructor() {
    timelineYearEffect(this.gameState, year => this.applyOverdrivePenalty(year));
  }

  buyUpgrade(upgradeId: string): boolean {
    const upgrade = this.data.getMercuryUpgrade(upgradeId);
    if (!upgrade) return false;

    const purchased = this.gameState.mercuryPurchasedUpgrades();
    if (purchased.includes(upgrade.id)) return false;

    const prereqsMet = upgrade.prerequisites.every((id) => purchased.includes(id));
    if (!prereqsMet) return false;

    const available = this.gameState.mercuryAvailableResources();
    if (
      available.commonOre < upgrade.cost.commonOre ||
      available.rareMetals < upgrade.cost.rareMetals ||
      available.polarVolatiles < upgrade.cost.polarVolatiles
    ) {
      return false;
    }

    this.gameState.updateMercuryResources({
      commonOre: -upgrade.cost.commonOre,
      rareMetals: -upgrade.cost.rareMetals,
      polarVolatiles: -upgrade.cost.polarVolatiles,
    });
    this.gameState.purchaseMercuryUpgrade(upgradeId);

    return true;
  }

  setOverdriveTier(tier: 0 | 1 | 2): void {
    this.gameState.setMercuryOverdriveTier(tier);
  }

  private applyOverdrivePenalty(_year: number): void {
    const tier = this.gameState.mercuryOverdriveTier();
    if (tier === 0) return;

    const overdrive = this.data.getMercuryOverdriveTier(tier as 1 | 2);
    if (!overdrive) return;

    const available = this.gameState.mercuryAvailableResources();
    const penalty = overdrive.penaltyPerYear;

    if (
      available.commonOre < penalty.commonOre ||
      available.rareMetals < penalty.rareMetals ||
      available.polarVolatiles < penalty.polarVolatiles
    ) {
      this.gameState.setMercuryOverdriveTier(0);
      return;
    }

    this.gameState.updateMercuryResources({
      commonOre: -penalty.commonOre,
      rareMetals: -penalty.rareMetals,
      polarVolatiles: -penalty.polarVolatiles,
    });
  }
}
