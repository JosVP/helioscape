import { signal } from '@angular/core';
import * as THREE from 'three';
import type { ColonizationPlanetId } from '@app/core/models';
import type { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import type { DataService } from '@app/core/services/data.service';
import type { GameStateService } from '@app/core/services/game-state.service';
import { getRelevantColonizationRegions } from '@app/core/systems/colonization/colonization-region-availability';
import type { ColonizationMarkerKind, ColonizationMarkerView } from './orrery-colonization-marker.model';
import { OrreryColonizationSurfaceController } from './orrery-colonization-surface-controller';
import type { ColonizationSurfacePalette } from './orrery-colonization-surface.model';
import { findSurfaceProjection } from './orrery-colonization-surface-selection';
import type { OrreryPlanetCollections } from './orrery-planets';
import { PLANET_ORBITS } from './orrery-scene.config';
import { getColonizationMarkerScale } from './orrery-colonization-population';
import { getColonizationSuggestionViews } from './orrery-colonization-suggestions';
import { transportClaims } from '@app/core/systems/colonization/settler-transport-target';
import { getProvisionalVenusMarkerViews } from './orrery-venus-provisional-markers';
import { getResearchOutpostMarkerViews } from './orrery-research-outpost-markers';
import { getResearchOutpostWorldState,
  isOuterResearchOutpostPlanetId } from '@app/core/models/colonization-outpost-world';
import { sameMarkers } from './orrery-colonization-marker-equality';
import { projectColonizationMarker } from './orrery-colonization-marker-projection';
import { getColonizationSettlementRead, getColonizationSettlementRegionId }
  from '@app/core/systems/colonization/colonization-settlement-read';
import { getCurrentSettlementTier } from '@app/core/systems/colonization/colonization-current-tier';
import { getOceanGeographyInput } from '@app/core/systems/colonization/colonization-ocean-geography';
import type { OrdinarySettlementRecord } from '@app/core/models/colonization-settlement.model';

export { projectColonizationMarker } from './orrery-colonization-marker-projection';
export class OrreryColonizationMarkers {
  readonly markerViews = signal<readonly ColonizationMarkerView[]>([], { equal: sameMarkers });
  private readonly surfaces: OrreryColonizationSurfaceController;
  constructor(
    private readonly data: DataService,
    private readonly gameState: GameStateService,
    private readonly uiState: ColonizationUiStateService,
    private readonly collections: OrreryPlanetCollections,
    private readonly getCamera: () => THREE.Camera,
    private readonly getSelectedPlanetId: () => string | null,
  ) { this.surfaces = new OrreryColonizationSurfaceController(collections); }
  configureSurfacePalette(palette: ColonizationSurfacePalette): void {
    this.surfaces.configurePalette(palette);
  }
  update(): void {
    const planetId = this.uiState.activePlanetId();
    const focusedPlanetId = this.getSelectedPlanetId();
    const selectedRegionId = this.uiState.selectedRegionId();
    const hoveredRegionId = this.uiState.hoveredRegionId();
    const selectedSettlementId = this.uiState.selectedSettlementId();
    const suggestionsDismissed = focusedPlanetId === 'mars' || focusedPlanetId === 'venus'
      ? this.uiState.dismissedSuggestions().includes(focusedPlanetId) : false;
    const selectedPhaseId = this.uiState.selectedProjectionPhaseId();
    const pathVariant = this.uiState.projectionPathVariant();
    const colonization = this.gameState.colonization();
    const terraforming = this.gameState.terraforming();
    const gameYear = this.gameState.gameYear();
    const planets = this.gameState.planets();
    const venusImpactComplete = this.gameState.europaState().impacted;
    const venusSolarDay = planets['venus']?.solarDayEarthDays ?? 117;
    const focusedDefinition = isColonizationPlanetId(focusedPlanetId)
      ? this.data.getColonizationPlanet(focusedPlanetId) : null;
    const focusedState = isColonizationPlanetId(focusedPlanetId)
      ? colonization[focusedPlanetId] : null;
    const geography = isColonizationPlanetId(focusedPlanetId)
      ? this.data.getColonizationPocGeography(focusedPlanetId) : null;
    const hasFocusedCloudSettlements = focusedState !== null &&
      Object.values(focusedState.settlements).some(settlement => settlement.kind === 'cloud');
    const atmosphericSites = focusedPlanetId === 'venus' && hasFocusedCloudSettlements
      ? this.data.getColonizationContractDefinitions().cloudSites : null;
    const selectedSettlement = focusedState?.settlements[selectedSettlementId ?? ''] ?? null;
    const surfaceRegionId = selectedRegionId ??
      (selectedSettlement ? getColonizationSettlementRegionId(selectedSettlement) : null);
    this.surfaces.update({ focusedPlanetId, activeModePlanetId: planetId,
      selectedRegionId: surfaceRegionId, selectedSettlementId, hoveredRegionId,
      suggestionsDismissed, transportSource: colonization,
      currentPhaseId: focusedPlanetId ? terraforming[focusedPlanetId]?.currentPhaseId ?? null : null,
      terraforming: focusedPlanetId ? terraforming[focusedPlanetId] : undefined,
      gameYear, definition: focusedDefinition, state: focusedState,
      developmentStages: this.data.getColonizationShared().developmentStages, geography, atmosphericSites });
    if (isOuterResearchOutpostPlanetId(focusedPlanetId)) {
      const mesh = this.collections.planetMeshes.get(focusedPlanetId);
      const config = PLANET_ORBITS[focusedPlanetId];
      if (!mesh || !config) {
        this.markerViews.set([]);
        return;
      }
      mesh.updateWorldMatrix(true, false);
      const world = getResearchOutpostWorldState(colonization, focusedPlanetId);
      this.markerViews.set(getResearchOutpostMarkerViews(
        focusedPlanetId, Object.values(world.researchOutposts),
        this.data.getColonizationContractDefinitions().outpostSites ?? [],
        this.uiState.selectedOuterOutpostPlanetId() === focusedPlanetId
          ? this.uiState.selectedOuterOutpostId() : null,
        site => projectColonizationMarker({
          latitude: site.position.latitudeDegrees, longitude: site.position.longitudeDegrees,
        }, config.visualRadius, mesh, this.getCamera()),
      ));
      return;
    }
    if (!planetId || focusedPlanetId !== planetId) {
      if (this.markerViews().length > 0) this.markerViews.set([]);
      return;
    }
    const mesh = this.collections.planetMeshes.get(planetId);
    const config = PLANET_ORBITS[planetId];
    if (!mesh || !config) {
      this.markerViews.set([]);
      return;
    }
    mesh.updateWorldMatrix(true, false);
    const state = colonization[planetId];
    const map = this.data.getColonizationPocGeography(planetId);
    const ocean = getOceanGeographyInput(this.data, planetId, terraforming[planetId],
      { planets, venusImpactComplete });
    const boundaries = new Map(map.boundaries
      .map(boundary => [boundary.regionId, boundary]));
    const regionViews = getRelevantColonizationRegions(
      this.data.getColonizationPlanet(planetId), state).flatMap((region) => {
      const settlement = Object.values(state.settlements).find((item): item is OrdinarySettlementRecord =>
        item.kind === 'ordinary' && item.regionId === region.id);
      const commitment = state.commitments.find((item) =>
        item.kind === 'founding' && item.regionId === region.id);
      if (!settlement && !commitment) return [];
      const anchor = boundaries.get(region.id)?.interiorAnchor;
      const coordinates = anchor
        ? { latitude: anchor[1], longitude: anchor[0] } : region.center;
      const projection = projectColonizationMarker(coordinates, config.visualRadius,
        mesh, this.getCamera());
      if (!projection.visible) return [];
      const tier = settlement ? getCurrentSettlementTier(settlement,
        this.data.getColonizationPlanet(planetId), terraforming[planetId], this.data, ocean) : null;
      const settlementRead = settlement
        ? getColonizationSettlementRead(state, settlement, tier?.status === 'ready' ? tier.tier : null)
        : null;
      const kind: ColonizationMarkerKind = settlement?.environment === 'underwater' ? 'marine-city'
        : settlement ? 'settlement' : commitment ? 'commitment' : 'candidate';
      const status = kind === 'marine-city' ? 'marine settlement'
        : kind === 'settlement' ? 'settlement' : 'colony commitment';
      const projected = findSurfaceProjection(region, selectedPhaseId, pathVariant);
      const projectionOverlay = projected?.surfaceState ?? (selectedPhaseId ? 'unavailable' : null);
      return [{ regionId: region.id, settlementId: planetId === 'venus' ? settlement?.id : undefined,
        label: settlement?.name ?? region.displayName,
        ariaLabel: `${region.displayName}, ${status}${projectionOverlay
          ? `, projected surface ${projectionOverlay.replace('_', ' ')}` : ''}. Select ${
            planetId === 'venus' && settlement ? 'settlement' : 'region'}.`, kind,
        xPercent: projection.xPercent, yPercent: projection.yPercent,
        selected: selectedRegionId === region.id || (!!settlement && selectedSettlementId === settlement.id),
        populationScale: settlement ? getColonizationMarkerScale(settlement.population) : 1,
        roleIcons: settlement ? [settlement.primaryFocus,
          ...(settlement.secondaryFocus ? [settlement.secondaryFocus.focus] : [])] : [],
        stage: settlementRead?.tier ?? null,
        projectionOverlay } satisfies ColonizationMarkerView];
    });
    const cloudConfig = planetId === 'venus' ? this.data.getColonizationPlanet('venus').cloudSettlements : null;
    const hasCloudMarkers = planetId === 'venus' &&
      Object.values(state.settlements).some(city => city.kind === 'cloud');
    const hasTerminatorMarkers = planetId === 'venus' && Object.keys(state.terminatorCities).length > 0;
    if ((hasCloudMarkers && (!atmosphericSites || !cloudConfig)) ||
        (hasTerminatorMarkers && (!map.venusVisuals || !cloudConfig))) {
      throw new Error('Venus special markers require their authored site or route data');
    }
    const cloudViews = planetId === 'venus' && cloudConfig && (hasCloudMarkers || hasTerminatorMarkers)
      ? getProvisionalVenusMarkerViews(map.venusVisuals ?? null, atmosphericSites ?? [],
        Object.values(state.settlements), Object.values(state.terminatorCities),
        state.cloudSettlementOperatingStates, cloudConfig,
        terraforming['venus'], gameYear, venusSolarDay, selectedSettlementId,
        (coordinates, radius) => projectColonizationMarker(coordinates, config.visualRadius,
          mesh, this.getCamera(), radius)) : [];
    const suggestions = getColonizationSuggestionViews(map, this.data.getColonizationPlanet(planetId),
      state, suggestionsDismissed, selectedRegionId,
      coordinates => projectColonizationMarker(coordinates, config.visualRadius, mesh, this.getCamera()),
      transportClaims(colonization, planetId).length > 0);
    const outposts = Object.values(state.researchOutposts);
    const outpostViews = outposts.length === 0 ? [] : getResearchOutpostMarkerViews(
      planetId, outposts, this.data.getColonizationContractDefinitions().outpostSites ?? [],
      selectedSettlementId,
      site => projectColonizationMarker({
        latitude: site.position.latitudeDegrees, longitude: site.position.longitudeDegrees,
      }, config.visualRadius, mesh, this.getCamera()),
    );
    this.markerViews.set([...regionViews, ...cloudViews, ...suggestions, ...outpostViews]);
  }

  clear(): void {
    this.markerViews.set([]);
    this.surfaces.clear();
  }

  inspectSurfaceResources(): ReturnType<OrreryColonizationSurfaceController['inspect']> {
    return this.surfaces.inspect();
  }

  getRegionMask(planetId: string): ReturnType<OrreryColonizationSurfaceController['getRegionMask']> {
    return this.surfaces.getRegionMask(planetId);
  }
}

export function isColonizationPlanetId(id: string | null): id is ColonizationPlanetId {
  return id === 'mars' || id === 'venus';
}
