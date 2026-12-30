import { Injectable, computed, inject, signal } from '@angular/core';
import type { ColonizationPlanetId } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { buildHighlyDevelopedEconomyQuery } from '@app/core/systems/colonization/colonization-highly-developed';
import { buildColonizationMilestoneQuery } from '@app/core/systems/colonization/colonization-milestone-commit';

@Injectable()
export class ColonizationLiveEconomyService {
  private readonly data = inject(DataService);
  private readonly game = inject(GameStateService);
  private readonly planetId = signal<ColonizationPlanetId | null>(null);

  readonly economy = computed(() => {
    const planetId = this.planetId();
    return planetId && this.data.getAllColonizationPlanets().some(planet => planet.planetId === planetId)
      ? buildHighlyDevelopedEconomyQuery(this.game.colonization(),
        planetId, this.game.gameYear(), this.data, this.game.terraforming(),
        { planets: this.game.planets(), venusImpactComplete: this.game.europaState().impacted },
        this.game.completedTechs()) : null;
  });
  readonly history = computed(() => {
    const planetId = this.planetId();
    return planetId ? this.game.colonization()[planetId].milestoneHistory : null;
  });
  readonly importPayment = computed(() => {
    const planetId = this.planetId(), ledger = this.game.colonization().annualResourceLedger;
    return planetId && ledger ? ledger.colonyImportPaymentsByPlanet[planetId] : null;
  });
  readonly milestone = computed(() => {
    const economy = this.economy();
    if (!economy) return null;
    return buildColonizationMilestoneQuery(this.game.colonization(), economy,
      this.game.europaState().impacted, this.game.terraforming()['venus']);
  });

  setPlanet(planetId: ColonizationPlanetId | null): void { this.planetId.set(planetId); }
}
