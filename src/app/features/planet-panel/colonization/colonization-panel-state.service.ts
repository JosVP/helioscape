import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import type { CloudSettlementBuoyancyChoice, ColonizationPlanetId } from '@app/core/models';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationService } from '@app/core/systems/colonization.service';
import { ColonizationProjectionService } from '@app/core/systems/colonization-projection.service';
import { VenusCloudSettlementService } from '@app/core/systems/colonization/venus-cloud-settlement.service';
import { getNextDevelopmentStage } from '@app/core/systems/colonization/colonization-economy';
import { getRelevantColonizationRegions } from '@app/core/systems/colonization/colonization-region-availability';
import { getAnnualGrowthRate, getStageConfig } from '@app/core/systems/colonization/colonization-growth';
import type { ColonizationPanelPreparation } from './colonization-preparation.model';
import { getColonizationPanelDetailRead } from './colonization-panel-detail.model';
import { getCoherentColonizationPreparation, getSelectedColonizationPreparation } from './colonization-preparation-guard';

/** Host-scoped read model; persisted state remains exclusively in GameStateService. */
@Injectable()
export class ColonizationPanelStateService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly colonization = inject(ColonizationService);
  private readonly projections = inject(ColonizationProjectionService);
  private readonly cloudSettlements = inject(VenusCloudSettlementService);
  private readonly planetIdValue = signal<ColonizationPlanetId>('mars');
  readonly uiState = inject(ColonizationUiStateService);
  readonly planetId = this.planetIdValue.asReadonly();
  private readonly preparationValue = signal<ColonizationPanelPreparation | null>(null);
  readonly preparation = computed(() => getCoherentColonizationPreparation(this.preparationValue(), this.planetId()));
  readonly selectedTargetId = computed(() => this.settlement()?.id
    ?? this.uiState.selectedSettlementId() ?? this.uiState.selectedRegionId());
  readonly selectedPreparation = computed(() => getSelectedColonizationPreparation(this.preparation(), this.selectedTargetId()));
  readonly isVenus = computed(() => this.planetId() === 'venus');
  readonly definition = computed(() => this.data.getColonizationPlanet(this.planetId()));
  readonly tuning = computed(() => this.data.getColonizationShared());
  readonly gameYear = computed(() => this.gameState.gameYear());
  readonly timelineRevision = computed(() => this.gameState.timelineRevision());
  readonly planetState = computed(() => this.gameState.colonization()[this.planetId()]);
  readonly settlements = computed(() => Object.values(this.planetState().settlements));
  readonly population = computed(() => this.settlements().reduce((sum, city) => sum + city.population, 0));
  readonly relevantRegions = computed(() =>
    getRelevantColonizationRegions(this.definition(), this.planetState()));
  readonly settlement = computed(() => {
    const id = this.uiState.selectedSettlementId();
    if (id) return this.planetState().settlements[id] ?? null;
    const regionId = this.uiState.selectedRegionId();
    return regionId ? this.settlements().find((city) => city.regionId === regionId) ?? null : null;
  });
  /** Actual occupied/candidate region, never the cloud settlement's planned destination. */
  readonly selectedRegion = computed(() => {
    const city = this.settlement();
    const regionId = city ? city.regionId : this.uiState.selectedRegionId();
    return this.definition().regions.find((region) => region.id === regionId) ?? null;
  });
  readonly projectionRegion = computed(() => {
    const city = this.settlement();
    const regionId = city?.regionId ?? this.uiState.selectedRegionId() ?? city?.plannedRegionId;
    return this.definition().regions.find((region) => region.id === regionId) ?? null;
  });
  readonly commitment = computed(() => {
    const city = this.settlement(), region = this.selectedRegion();
    return this.planetState().commitments.find((item) => city ? item.settlementId === city.id
      : region && item.kind === 'founding' && item.regionId === region.id) ?? null;
  });
  readonly detailRead = computed(() => getColonizationPanelDetailRead({
    prepared: this.preparation()?.detail ?? null, settlement: this.settlement(),
    region: this.selectedRegion(), commitment: this.commitment(), selectedTargetId: this.selectedTargetId(),
  }));
  readonly pendingFoundings = computed(() => this.planetState().commitments
    .filter((item) => item.kind === 'founding'));
  readonly pendingDevelopments = computed(() => this.planetState().commitments
    .filter((item) => item.kind === 'development').map((commitment) => ({ ...commitment,
      name: this.planetState().settlements[commitment.settlementId]?.name ?? commitment.settlementId })));
  readonly cloudProjects = computed(() => this.isVenus() ? this.cloudSettlements.projects().map((project) =>
    ({ ...project, completionYear: this.cloudSettlements.projectCompletionYear(project.id) })) : []);
  readonly planetOutput = computed(() => this.colonization.getPlanetOutput(this.planetId()));
  readonly settlementOutput = computed(() => {
    const city = this.settlement();
    return city ? this.colonization.getSettlementOutput(this.planetId(), city.id) : null;
  });
  readonly nextStage = computed(() => {
    const city = this.settlement();
    return city ? getNextDevelopmentStage(city.developmentStage, this.tuning().developmentStages) : null;
  });
  readonly stageViews = computed(() => {
    const city = this.settlement();
    const currentIndex = this.tuning().developmentStages.findIndex((stage) => stage.id === city?.developmentStage);
    return this.tuning().developmentStages.map((stage, index) => ({ ...stage,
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
  readonly annualGrowthPercent = computed(() => {
    const city = this.settlement();
    if (!city || city.population <= 0) return 0;
    const lookup = this.currentProjection();
    const tuning = this.tuning();
    const habitability = city.type === 'surface'
      ? lookup?.status === 'available' ? lookup.projection.habitabilityStars : 0
      : tuning.growth.engineeredSettlementHabitabilityStars;
    // Quote today's rate, not a replay of a former cloud/region growth anchor after transition.
    return getAnnualGrowthRate(city.population, habitability,
      getStageConfig(city.developmentStage, tuning.developmentStages), tuning) * 100;
  });
  readonly altitudeKm = computed(() => {
    const city = this.settlement();
    return city?.type === 'cloud' ? this.cloudSettlements.altitudeKm(city) : null;
  });
  readonly atmosphereEra = computed(() => this.gameState.terraforming()['venus']?.currentPhaseId
    .replace('venus_', '').replaceAll('_', ' ') ?? 'pre-cooling');
  readonly contextKey = computed(() => {
    const city = this.settlement();
    return `${this.planetId()}:${city ? `development:${city.id}`
      : `founding:${this.isVenus() ? 'cloud' : this.selectedRegion()?.id ?? 'none'}`}`;
  });

  constructor() {
    effect(() => this.uiState.syncProjectionPath(this.projections.getActiveVariant(this.planetId())));
    effect(() => {
      const id = this.uiState.selectedSettlementId();
      const missing = id && !this.planetState().settlements[id];
      if (missing && this.uiState.activePlanetId() === this.planetId()) {
        untracked(() => this.uiState.clearSelection());
      }
    });
  }

  setPlanet(planetId: ColonizationPlanetId): void { this.planetIdValue.set(planetId); }
  setPreparation(value: ColonizationPanelPreparation | null): void { this.preparationValue.set(value); }
  selectSettlement(id: string): void {
    const city = this.planetState().settlements[id];
    if (!city) return;
    // Keep Mars's region selection contract for its existing globe markers.
    if (!this.isVenus() && city.regionId) this.uiState.selectRegion(this.planetId(), city.regionId);
    else this.uiState.selectSettlement(this.planetId(), id);
  }
  selectProjection(phaseId: string | null): void { this.uiState.selectProjectionPhase(phaseId); }
  chooseBuoyancy(choice: CloudSettlementBuoyancyChoice): boolean {
    const city = this.settlement();
    return !!city && this.isVenus() && this.cloudSettlements.chooseBuoyancy(city.id, choice);
  }
}