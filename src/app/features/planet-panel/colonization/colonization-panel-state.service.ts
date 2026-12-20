import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import type { CloudSettlementBuoyancyChoice, ColonizationPlanetId,
  RegionalOrCloudSettlementRecord, ResearchOutpostRecord } from '@app/core/models';
import type { ColonizationAnnualPlanetActuals } from '@app/core/models/mercury-annual-resource-ledger.model';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationProjectionService } from '@app/core/systems/colonization-projection.service';
import { VenusCloudSettlementService } from '@app/core/systems/colonization/venus-cloud-settlement.service';
import { getRelevantColonizationRegions } from '@app/core/systems/colonization/colonization-region-availability';
import { getCurrentSettlementTier } from '@app/core/systems/colonization/colonization-current-tier';
import { getCloudSettlementTier, getNextSettlementTier, getSettlementTierThreshold } from '@app/core/systems/colonization/colonization-tier';
import { getCurrentAnnualGrowthPercent } from '@app/core/systems/colonization/colonization-current-growth';
import { getOceanGeographyInput } from '@app/core/systems/colonization/colonization-ocean-geography';
import { getColonizationSettlementRead, getColonizationSettlementRegionId, getColonizationSettlementType } from '@app/core/systems/colonization/colonization-settlement-read';
import type { SettlementTier } from '@app/core/models/colonization-settlement.model';
import type { ColonizationPanelPreparation } from './colonization-preparation.model';
import { getColonizationPanelDetailRead } from './colonization-panel-detail.model';
import { getCoherentColonizationPreparation, getSelectedColonizationPreparation } from './colonization-preparation-guard';
import { getCloudProjectRosterReads } from './colonization-cloud-project-read';

/** Host-scoped read model; persisted state remains exclusively in GameStateService. */
@Injectable()
export class ColonizationPanelStateService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly projections = inject(ColonizationProjectionService);
  private readonly cloudSettlements = inject(VenusCloudSettlementService);
  private readonly planetIdValue = signal<ColonizationPlanetId>('mars');
  readonly uiState = inject(ColonizationUiStateService);
  readonly planetId = this.planetIdValue.asReadonly();
  private readonly preparationValue = signal<ColonizationPanelPreparation | null>(null);
  readonly preparation = computed(() => getCoherentColonizationPreparation(this.preparationValue(), this.planetId()));
  readonly selectedTargetId = computed(() => this.settlement()?.id ?? this.uiState.selectedSettlementId()
    ?? this.uiState.selectedRegionId());
  readonly selectedPreparation = computed(() => getSelectedColonizationPreparation(this.preparation(), this.selectedTargetId()));
  readonly isVenus = computed(() => this.planetId() === 'venus');
  readonly definition = computed(() => this.data.getColonizationPlanet(this.planetId()));
  readonly tuning = computed(() => this.data.getColonizationShared());
  readonly gameYear = computed(() => this.gameState.gameYear());
  readonly timelineRevision = computed(() => this.gameState.timelineRevision());
  readonly planetState = computed(() => this.gameState.colonization()[this.planetId()]);
  readonly annualActuals = computed<ColonizationAnnualPlanetActuals | null>(() => {
    const ledger = this.gameState.colonization().annualResourceLedger;
    if (!ledger) return null;
    const planetId = this.planetId();
    return {
      year: ledger.year,
      importedTonnes: ledger.colonyImportedTonnesByPlanet[planetId],
      unmetTonnes: ledger.colonyUnmetTonnesByPlanet[planetId],
      mercuryPayment: ledger.colonyImportPaymentsByPlanet[planetId],
    };
  });
  readonly settlements = computed(() => Object.values(this.planetState().settlements));
  readonly settlementReads = computed(() => this.settlements().map((city) =>
    getColonizationSettlementRead(this.planetState(), city, this.settlementTier(city))));
  readonly settlementRead = computed(() => {
    const city = this.settlement();
    return city ? getColonizationSettlementRead(this.planetState(), city, this.settlementTier(city)) : null;
  });
  readonly settlementTierResult = computed(() => {
    const city = this.settlement();
    if (city?.kind === 'cloud') return getCloudSettlementTier({
      population: city.population, populationConfig: this.definition().cloudSettlements?.population,
    });
    return city ? getCurrentSettlementTier(city, this.definition(),
      this.gameState.terraforming()[this.planetId()], this.data, this.currentOcean()) : null;
  });
  readonly currentTier = computed(() => {
    const result = this.settlementTierResult();
    return result?.status === 'ready' ? result.tier : null;
  });
  readonly population = computed(() => this.gameState.planets()[this.planetId()].population);
  readonly relevantRegions = computed(() =>
    getRelevantColonizationRegions(this.definition(), this.planetState()));
  readonly settlement = computed(() => {
    const id = this.uiState.selectedSettlementId();
    if (id) return this.planetState().settlements[id] ?? null;
    const regionId = this.uiState.selectedRegionId();
    return regionId ? this.settlements().find((city) =>
      getColonizationSettlementRegionId(city) === regionId) ?? null : null;
  });
  readonly outpost = computed<ResearchOutpostRecord | null>(() => {
    const id = this.uiState.selectedSettlementId();
    return id ? this.planetState().researchOutposts[id] ?? null : null;
  });
  /** Actual occupied/candidate region, never the cloud settlement's planned destination. */
  readonly selectedRegion = computed(() => {
    const city = this.settlement();
    const regionId = city ? getColonizationSettlementRegionId(city) : this.uiState.selectedRegionId();
    return this.definition().regions.find((region) => region.id === regionId) ?? null;
  });
  readonly projectionRegion = computed(() => {
    const city = this.settlement();
    const regionId = city ? getColonizationSettlementRegionId(city) ??
      this.uiState.selectedRegionId() ??
      this.planetState().venusTransitions[city.id]?.destinationRegionId : this.uiState.selectedRegionId();
    return this.definition().regions.find((region) => region.id === regionId) ?? null;
  });
  readonly commitment = computed(() => {
    const city = this.settlement(), region = this.selectedRegion();
    return this.planetState().commitments.find((item) => city ? item.settlementId === city.id
      : region && item.kind === 'founding' && item.regionId === region.id) ?? null;
  });
  readonly detailRead = computed(() => getColonizationPanelDetailRead({
    prepared: this.preparation()?.detail ?? null, settlement: this.settlement(), selectedTargetId: this.selectedTargetId(),
    outpost: this.outpost(), outpostCatalogs: this.data.getColonizationContractDefinitions().outpostSites ?? [],
    region: this.selectedRegion(), commitment: this.commitment(),
  }));
  readonly pendingFoundings = computed(() => this.planetState().commitments
    .filter((item) => item.kind === 'founding'));
  readonly cloudProjects = computed(() => {
    if (!this.isVenus()) return [];
    return getCloudProjectRosterReads(this.cloudSettlements.projects(), this.gameState.colonization(),
      projectId => this.cloudSettlements.projectCompletionYear(projectId));
  });
  readonly nextTier = computed(() => {
    const city = this.settlement(), result = this.settlementTierResult();
    if (city?.kind !== 'ordinary' || result?.status !== 'ready' || !('capacityFactors' in result)) return null;
    const id = getNextSettlementTier(result.tier);
    const minimumPopulation = id
      ? getSettlementTierThreshold(result.capacityFactors, this.data.getColonizationPopulationTuning(), id)
      : null;
    return id && minimumPopulation !== null ? { id, minimumPopulation } : null;
  });
  readonly stageViews = computed(() => {
    const currentTier = this.currentTier();
    const tiers = ['pioneer', 'established', 'developed', 'highly_developed'] as const;
    const currentIndex = tiers.findIndex((tier) => tier === currentTier);
    return currentTier === null ? [] : tiers.map((id, index) => ({ id,
      current: index === currentIndex, complete: index < currentIndex }));
  });
  readonly projectionTimeline = computed(() => this.projections.getTimeline(this.planetId()));
  readonly currentProjection = computed(() => {
    const region = this.projectionRegion();
    return region ? this.projections.lookup(this.planetId(), region.id, null) : null;
  });
  readonly projectedProjection = computed(() => {
    const region = this.projectionRegion(), phase = this.uiState.selectedProjectionPhaseId();
    return region && phase ? this.projections.lookup(this.planetId(), region.id, phase) : null;
  });
  readonly adjacentNames = computed(() => this.selectedRegion()?.neighborRegionIds.flatMap((id) => {
    const region = this.definition().regions.find((item) => item.id === id);
    return region ? [region.displayName] : [];
  }) ?? []);
  readonly annualGrowthPercent = computed<number | null>(() => {
    const city = this.settlement();
    return city ? getCurrentAnnualGrowthPercent(city, this.gameState.colonization(), this.definition(),
      this.gameState.terraforming()[this.planetId()], this.data, this.currentOcean()) : null;
  });
  readonly altitudeKm = computed(() => {
    const city = this.settlement();
    return city && getColonizationSettlementType(city) === 'cloud'
      ? this.cloudSettlements.altitudeKm(city) : null;
  });
  readonly atmosphereEra = computed(() => this.gameState.terraforming()['venus']?.currentPhaseId
    .replace('venus_', '').replaceAll('_', ' ') ?? 'pre-cooling');
  readonly contextKey = computed(() => {
    const city = this.settlement(), outpost = this.outpost();
    return `${this.planetId()}:${city ? `development:${city.id}`
      : outpost ? `outpost:${outpost.id}`
        : `founding:${this.isVenus() ? 'cloud' : this.selectedRegion()?.id ?? 'none'}`}`;
  });

  constructor() {
    effect(() => this.uiState.syncProjectionPath(this.projections.getActiveVariant(this.planetId())));
    effect(() => {
      const id = this.uiState.selectedSettlementId();
      const missing = id && !this.planetState().settlements[id] && !this.planetState().researchOutposts[id];
      if (missing && this.uiState.activePlanetId() === this.planetId()) {
        untracked(() => this.uiState.clearSelection());
      }
    });
  }

  setPlanet(planetId: ColonizationPlanetId): void { this.planetIdValue.set(planetId); }
  setPreparation(value: ColonizationPanelPreparation | null): void { this.preparationValue.set(value); }
  private settlementTier(city: RegionalOrCloudSettlementRecord): SettlementTier | null {
    if (city.kind === 'cloud') {
      const result = getCloudSettlementTier({
        population: city.population, populationConfig: this.definition().cloudSettlements?.population,
      });
      return result.status === 'ready' ? result.tier : null;
    }
    const result = getCurrentSettlementTier(city, this.definition(),
      this.gameState.terraforming()[this.planetId()], this.data, this.currentOcean());
    return result?.status === 'ready' ? result.tier : null;
  }
  private currentOcean() {
    const planetId = this.planetId();
    return getOceanGeographyInput(this.data, planetId, this.gameState.terraforming()[planetId],
      { planets: this.gameState.planets(), venusImpactComplete: this.gameState.europaState().impacted });
  }
  selectSettlement(id: string): void {
    const city = this.planetState().settlements[id];
    if (!city) return;
    // Keep Mars's region selection contract for its existing globe markers.
    const regionId = getColonizationSettlementRegionId(city);
    if (!this.isVenus() && regionId) this.uiState.selectRegion(this.planetId(), regionId);
    else this.uiState.selectSettlement(this.planetId(), id);
  }
  selectProjection(phaseId: string | null): void { this.uiState.selectProjectionPhase(phaseId); }
  chooseBuoyancy(choice: CloudSettlementBuoyancyChoice): boolean {
    const city = this.settlement();
    return !!city && this.isVenus() && this.cloudSettlements.chooseBuoyancy(city.id, choice);
  }
}