import { Injectable, signal } from '@angular/core';
import type { Signal } from '@angular/core';
import type { ColonizationPlanetId, OuterResearchOutpostPlanetId, PhasePathVariant } from '@app/core/models';
import { Subject } from 'rxjs';

export interface ColonizationSuggestionSelection {
  readonly planetId: ColonizationPlanetId;
  readonly regionId: string;
}

/** Transient cross-feature state shared by planet panel and the existing orrery scene. */
@Injectable({ providedIn: 'root' })
export class ColonizationUiStateService {
  private readonly activePlanetIdValue = signal<ColonizationPlanetId | null>(null);
  private readonly selectedRegionIdValue = signal<string | null>(null);
  private readonly hoveredRegionIdValue = signal<string | null>(null);
  private readonly selectedSettlementIdValue = signal<string | null>(null);
  private readonly selectedOuterOutpostPlanetIdValue = signal<OuterResearchOutpostPlanetId | null>(null);
  private readonly selectedOuterOutpostIdValue = signal<string | null>(null);
  private readonly selectedProjectionPhaseIdValue = signal<string | null>(null);
  private readonly projectionPathVariantValue = signal<PhasePathVariant>('default');
  private readonly dismissedSuggestionsValue = signal<readonly ColonizationPlanetId[]>([]);
  private timelineRevision: number | null = null;
  private readonly suggestionSelection = new Subject<ColonizationSuggestionSelection>();
  readonly suggestionSelected$ = this.suggestionSelection.asObservable();

  readonly activePlanetId: Signal<ColonizationPlanetId | null> =
    this.activePlanetIdValue.asReadonly();
  readonly selectedRegionId: Signal<string | null> = this.selectedRegionIdValue.asReadonly();
  readonly hoveredRegionId: Signal<string | null> = this.hoveredRegionIdValue.asReadonly();
  readonly selectedSettlementId: Signal<string | null> = this.selectedSettlementIdValue.asReadonly();
  readonly selectedOuterOutpostPlanetId: Signal<OuterResearchOutpostPlanetId | null> =
    this.selectedOuterOutpostPlanetIdValue.asReadonly();
  readonly selectedOuterOutpostId: Signal<string | null> = this.selectedOuterOutpostIdValue.asReadonly();
  readonly selectedProjectionPhaseId: Signal<string | null> =
    this.selectedProjectionPhaseIdValue.asReadonly();
  readonly projectionPathVariant: Signal<PhasePathVariant> =
    this.projectionPathVariantValue.asReadonly();
  readonly dismissedSuggestions = this.dismissedSuggestionsValue.asReadonly();

  syncTimeline(revision: number): void {
    if (this.timelineRevision !== null && this.timelineRevision !== revision) {
      this.clearSelection();
      this.hoveredRegionIdValue.set(null);
      this.dismissedSuggestionsValue.set([]);
    }
    this.timelineRevision = revision;
  }

  activate(planetId: ColonizationPlanetId): void {
    if (this.activePlanetIdValue() !== planetId) {
      this.selectedRegionIdValue.set(null);
      this.hoveredRegionIdValue.set(null);
      this.selectedSettlementIdValue.set(null);
      this.clearOuterOutpostSelection();
      this.selectedProjectionPhaseIdValue.set(null);
    }
    this.activePlanetIdValue.set(planetId);
  }

  deactivate(): void {
    this.activePlanetIdValue.set(null);
    this.selectedRegionIdValue.set(null);
    this.hoveredRegionIdValue.set(null);
    this.selectedSettlementIdValue.set(null);
    this.clearOuterOutpostSelection();
    this.selectedProjectionPhaseIdValue.set(null);
  }

  selectRegion(planetId: ColonizationPlanetId, regionId: string): void {
    if (this.activePlanetIdValue() !== planetId) return;
    if (this.selectedRegionIdValue() !== regionId) this.selectedProjectionPhaseIdValue.set(null);
    this.selectedRegionIdValue.set(regionId);
    this.selectedSettlementIdValue.set(null);
  }

  selectSuggestion(planetId: ColonizationPlanetId, regionId: string): void {
    if (this.activePlanetIdValue() !== planetId) return;
    this.selectRegion(planetId, regionId);
    this.suggestionSelection.next({ planetId, regionId });
  }

  selectGlobeRegion(planetId: ColonizationPlanetId, regionId: string): void {
    if (planetId === 'venus' && this.selectedSettlementIdValue()) {
      this.selectPlannedRegion(planetId, regionId);
    } else {
      this.selectRegion(planetId, regionId);
    }
  }

  hoverRegion(planetId: ColonizationPlanetId, regionId: string | null): void {
    if (this.activePlanetIdValue() !== planetId) return;
    this.hoveredRegionIdValue.set(regionId);
  }

  selectSettlement(planetId: ColonizationPlanetId, settlementId: string): void {
    if (this.activePlanetIdValue() !== planetId) return;
    this.selectedRegionIdValue.set(null);
    this.hoveredRegionIdValue.set(null);
    this.selectedProjectionPhaseIdValue.set(null);
    this.selectedSettlementIdValue.set(settlementId);
    this.clearOuterOutpostSelection();
  }

  selectOuterResearchOutpost(planetId: OuterResearchOutpostPlanetId, outpostId: string): void {
    this.selectedOuterOutpostPlanetIdValue.set(planetId);
    this.selectedOuterOutpostIdValue.set(outpostId);
    this.selectedRegionIdValue.set(null);
    this.hoveredRegionIdValue.set(null);
    this.selectedSettlementIdValue.set(null);
    this.selectedProjectionPhaseIdValue.set(null);
  }

  selectPlannedRegion(planetId: ColonizationPlanetId, regionId: string): void {
    if (this.activePlanetIdValue() !== planetId || !this.selectedSettlementIdValue()) return;
    if (this.selectedRegionIdValue() !== regionId) this.selectedProjectionPhaseIdValue.set(null);
    this.selectedRegionIdValue.set(regionId);
  }

  clearSelection(): void {
    this.selectedRegionIdValue.set(null);
    this.selectedSettlementIdValue.set(null);
    this.selectedProjectionPhaseIdValue.set(null);
    this.clearOuterOutpostSelection();
  }

  selectProjectionPhase(phaseId: string | null): void {
    if (this.activePlanetIdValue()) this.selectedProjectionPhaseIdValue.set(phaseId);
  }

  syncProjectionPath(variant: PhasePathVariant): void {
    if (this.projectionPathVariantValue() === variant) return;
    this.projectionPathVariantValue.set(variant);
    this.selectedProjectionPhaseIdValue.set(null);
  }

  dismissSuggestions(planetId: ColonizationPlanetId): void {
    if (!this.dismissedSuggestionsValue().includes(planetId)) {
      this.dismissedSuggestionsValue.update(ids => [...ids, planetId]);
    }
  }

  private clearOuterOutpostSelection(): void {
    this.selectedOuterOutpostPlanetIdValue.set(null);
    this.selectedOuterOutpostIdValue.set(null);
  }
}
