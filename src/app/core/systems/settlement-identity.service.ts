import { Injectable, inject } from '@angular/core';
import type {
  ColonizationPlanetDefinition, ColonizationPlanetId, ColonizationTimelineEntry,
  RegionalOrCloudSettlementRecord, SettlementIdentityTagView, SettlementTier,
  SettlementNameSuggestion, SettlementNameValidation,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import {
  buildColonizationTimeline, deriveSettlementSubtitle, deriveSettlementTags,
} from './colonization/colonization-identity';
import { getSettlementTier } from './colonization/colonization-tier';
import { applyOceanGeography, findRegionProjection, getActiveProjectionContext } from './colonization/colonization-projection';
import { validateSettlementName } from './colonization/settlement-name';
import { getOceanGeographyInput } from './colonization/colonization-ocean-geography';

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
    const definition = this.data.getColonizationPlanet(planetId);
    const terraforming = this.gameState.terraforming()[planetId];
    const phaseId = terraforming?.currentPhaseId ?? null;
    const context = getActiveProjectionContext(terraforming);
    return deriveSettlementTags(settlement, state, definition, this.data.getColonizationShared(),
      phaseId, context, this.currentTier(settlement, definition, phaseId, context),
      getOceanGeographyInput(this.data, planetId, terraforming, {
        planets: this.gameState.planets(), venusImpactComplete: this.gameState.europaState().impacted,
      }));
  }

  subtitle(planetId: ColonizationPlanetId, settlementId: string): string | null {
    const state = this.gameState.colonization()[planetId];
    const settlement = state.settlements[settlementId];
    if (!settlement) return null;
    const terraforming = this.gameState.terraforming()[planetId];
    return deriveSettlementSubtitle(settlement, this.data.getColonizationPlanet(planetId),
      this.data.getColonizationContractDefinitions().focuses,
      terraforming?.currentPhaseId ?? null, getActiveProjectionContext(terraforming),
      getOceanGeographyInput(this.data, planetId, terraforming, {
        planets: this.gameState.planets(), venusImpactComplete: this.gameState.europaState().impacted,
      }));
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

  private currentTier(
    settlement: RegionalOrCloudSettlementRecord,
    definition: ColonizationPlanetDefinition, phaseId: string | null,
    context: ReturnType<typeof getActiveProjectionContext>): SettlementTier | null {
    if (settlement.kind !== 'ordinary') return null;
    const region = definition.regions.find((item) => item.id === settlement.regionId);
    const size = this.data.getColonizationMockRegionSize(definition.planetId, settlement.regionId);
    const rawProjection = region ? findRegionProjection(region.projections, phaseId,
      context.activeVariant, context.activeChoiceIds) : undefined;
    const projection = region && rawProjection ? applyOceanGeography(region, rawProjection, context,
      getOceanGeographyInput(this.data, settlement.planetId, this.gameState.terraforming()[settlement.planetId],
        { planets: this.gameState.planets(), venusImpactComplete: this.gameState.europaState().impacted })) : undefined;
    if (!region || !size || !projection) return null;
    const contracts = this.data.getColonizationContractDefinitions();
    const result = getSettlementTier({ settlement, regionSize: size,
      habitabilityStars: projection.habitabilityStars,
      economyTuning: contracts.economy, populationTuning: contracts.population });
    if (result.status === 'rejected') {
      throw new Error(`Settlement identity tier rejected for "${settlement.id}": ${result.reason}`);
    }
    return result.status === 'ready' ? result.tier : null;
  }
}
