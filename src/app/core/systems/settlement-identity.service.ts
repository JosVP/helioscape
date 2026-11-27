import { Injectable, inject } from '@angular/core';
import type {
  ColonizationPlanetId, ColonizationTimelineEntry, SettlementIdentityTagView,
  SettlementNameSuggestion, SettlementNameValidation,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import {
  buildColonizationTimeline, deriveSettlementTags,
} from './colonization/colonization-identity';
import { validateSettlementName } from './colonization/settlement-name';
import { getActiveProjectionContext } from './colonization/colonization-projection';

@Injectable({ providedIn: 'root' })
export class SettlementIdentityService {
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);

  suggestions(planetId: ColonizationPlanetId,
    regionId: string | null = null): readonly SettlementNameSuggestion[] {
    const suggestions = this.data.getColonizationPlanet(planetId).identity.suggestedNames;
    if (regionId === null) return suggestions;
    const regional = suggestions.filter((item) => item.regionId === regionId);
    return regional.length > 0 ? regional : suggestions.filter((item) => item.regionId === undefined);
  }

  suggestedName(planetId: ColonizationPlanetId, regionId: string | null = null): string {
    const used = this.usedNames(planetId);
    return this.suggestions(planetId, regionId)
      .find((item) => !used.has(item.name.toLocaleLowerCase()))?.name ?? '';
  }

  validateName(planetId: ColonizationPlanetId, value: string,
    exceptSettlementId?: string): SettlementNameValidation {
    return validateSettlementName(value, this.data.getColonizationShared().identity,
      this.namesExcept(planetId, exceptSettlementId));
  }

  rename(planetId: ColonizationPlanetId, settlementId: string, value: string): boolean {
    const validation = this.validateName(planetId, value, settlementId);
    const state = this.gameState.colonization();
    const settlement = state[planetId].settlements[settlementId];
    if (!validation.isValid || !settlement) return false;
    this.gameState.setColonizationState({ ...state, [planetId]: { ...state[planetId],
      settlements: { ...state[planetId].settlements,
        [settlementId]: { ...settlement, name: validation.normalizedName } } } });
    return true;
  }

  tags(planetId: ColonizationPlanetId,
    settlementId: string): readonly SettlementIdentityTagView[] {
    const state = this.gameState.colonization()[planetId];
    const settlement = state.settlements[settlementId];
    if (!settlement) return [];
    return deriveSettlementTags(settlement, state, this.data.getColonizationPlanet(planetId),
      this.data.getColonizationShared(),
      this.gameState.terraforming()[planetId]?.currentPhaseId ?? null,
      getActiveProjectionContext(this.gameState.terraforming()[planetId]));
  }

  timeline(planetId: ColonizationPlanetId): readonly ColonizationTimelineEntry[] {
    return buildColonizationTimeline(this.gameState.colonization()[planetId],
      this.data.getColonizationPlanet(planetId));
  }

  private usedNames(planetId: ColonizationPlanetId): Set<string> {
    return new Set(this.namesExcept(planetId).map((name) => name.toLocaleLowerCase()));
  }

  private namesExcept(planetId: ColonizationPlanetId, exceptSettlementId?: string): string[] {
    const state = this.gameState.colonization()[planetId];
    return [...Object.values(state.settlements).filter((item) => item.id !== exceptSettlementId),
      ...Object.values(state.cloudSettlementProjects)]
      .map((item) => item.name);
  }
}
