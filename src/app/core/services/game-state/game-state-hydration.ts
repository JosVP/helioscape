import type { PlanetState, PlanetTerraformingState, SerializedGameState } from '@app/core/models';
import type { GameStateSignals } from './game-state-signals';
import {
  INITIAL_EUROPA, INITIAL_MINERS, INITIAL_RESERVATIONS, INITIAL_RESOURCES, INITIAL_YEAR,
} from './game-state.defaults';

export function resetGameState(signals: GameStateSignals, initialPlanets: SerializedGameState['planets'],
  initialUnlocks: SerializedGameState['planetUnlocks']): void {
  signals.gameYear.set(INITIAL_YEAR);
  signals.gameSpeed.set(1);
  signals.isPaused.set(false);
  signals.interactionLocked.set(false);
  signals.isFirstPlaythrough.set(true);
  signals.planets.set(initialPlanets);
  signals.completedTechs.set([]);
  signals.completedResearchYears.set({});
  signals.activeResearch.set([]);
  signals.arcLog.set({});
  signals.pendingFork.set(null);
  signals.planetUnlocks.set(initialUnlocks);
  signals.mercuryResources.set({ ...INITIAL_RESOURCES });
  signals.mercuryBuildings.set([]);
  signals.mercuryBuildQueue.set([]);
  signals.dysonPanelCount.set(0);
  signals.dysonPanelsAwaitingLaunch.set(0);
  signals.dysonPanelTier.set('basic');
  signals.dysonCoveragePercent.set(0);
  signals.dysonEnergyWatts.set(0);
  signals.kardashevLevel.set(0);
  signals.completedMilestones.set([]);
  signals.naturalistCount.set(0);
  signals.architectCount.set(0);
  signals.colonistBonuses.set({ denseLiving: false, openEnvironment: false });
  signals.earthFlags.set({});
  signals.cultureEventQueue.set([]);
  signals.cultureEventHistory.set([]);
  signals.bioPhases.set({});
  signals.bioComposer.set({});
  signals.europaState.set({ ...INITIAL_EUROPA });
  signals.terraforming.set({});
  signals.mercurySelectedZone.set(null);
  signals.mercuryMiners.set({ ...INITIAL_MINERS, assignments: {} });
  signals.mercurySlotStates.set({});
  signals.resourceReservations.set({ ...INITIAL_RESERVATIONS });
  signals.mercuryPurchasedUpgrades.set([]);
  signals.mercuryOverdriveTier.set(0);
  signals.mercuryStartingBuildStep.set(0);
  signals.mercuryStartingBuildComplete.set(false);
}

export function hydrateGameState(signals: GameStateSignals, state: SerializedGameState,
  fallbackUnlocks: SerializedGameState['planetUnlocks']): void {
  signals.gameYear.set(state.gameYear);
  signals.gameSpeed.set(state.gameSpeed);
  signals.isPaused.set(state.isPaused);
  signals.interactionLocked.set(false);
  signals.isFirstPlaythrough.set(state.isFirstPlaythrough);
  signals.currentSaveSlot.set(state.currentSaveSlot);
  signals.planets.set(normalizePlanets(state.planets));
  signals.completedTechs.set(state.completedTechs);
  signals.completedResearchYears.set(state.completedResearchYears ?? {});
  signals.activeResearch.set(state.activeResearch);
  signals.arcLog.set(state.arcLog ?? {});
  signals.pendingFork.set(state.pendingFork);
  signals.planetUnlocks.set(state.planetUnlocks ?? fallbackUnlocks);
  signals.mercuryResources.set(state.mercuryResources);
  signals.mercuryBuildings.set(state.mercuryBuildings);
  signals.mercuryBuildQueue.set(state.mercuryBuildQueue);
  signals.dysonPanelCount.set(state.dysonPanelCount);
  signals.dysonPanelsAwaitingLaunch.set(state.dysonPanelsAwaitingLaunch ?? 0);
  signals.dysonPanelTier.set(state.dysonPanelTier);
  signals.dysonCoveragePercent.set(state.dysonCoveragePercent);
  signals.dysonEnergyWatts.set(state.dysonEnergyWatts);
  signals.kardashevLevel.set(state.kardashevLevel);
  signals.completedMilestones.set(state.completedMilestones);
  signals.naturalistCount.set(state.naturalistCount);
  signals.architectCount.set(state.architectCount);
  signals.colonistBonuses.set(state.colonistBonuses);
  signals.earthFlags.set(state.earthFlags);
  signals.cultureEventQueue.set(state.cultureEventQueue);
  signals.cultureEventHistory.set(state.cultureEventHistory);
  signals.bioPhases.set(state.bioPhases);
  signals.bioComposer.set(state.bioComposer ?? {});
  signals.europaState.set({ ...state.europaState, venusSolarDayResult: state.europaState.venusSolarDayResult ?? 0 });
  signals.terraforming.set(normalizeTerraforming(state.terraforming ?? {}));
  signals.mercurySelectedZone.set(state.mercurySelectedZone ?? null);
  signals.mercuryMiners.set(state.mercuryMiners ?? { ...INITIAL_MINERS, assignments: {} });
  signals.mercurySlotStates.set(state.mercurySlotStates ?? {});
  signals.resourceReservations.set(state.resourceReservations ?? { ...INITIAL_RESERVATIONS });
  signals.mercuryPurchasedUpgrades.set(state.mercuryPurchasedUpgrades ?? []);
  signals.mercuryOverdriveTier.set(state.mercuryOverdriveTier ?? 0);
  signals.mercuryStartingBuildStep.set(state.mercuryStartingBuildStep ?? 0);
  signals.mercuryStartingBuildComplete.set(state.mercuryStartingBuildComplete ?? false);
}

function normalizeTerraforming(raw: Record<string, PlanetTerraformingState>): Record<string, PlanetTerraformingState> {
  return Object.fromEntries(Object.entries(raw).map(([id, state]) => {
    const legacy = state as Partial<PlanetTerraformingState>;
    return [id, { ...state, dysonShadeInTransit: legacy.dysonShadeInTransit ?? [],
      asteroidDeliveries: legacy.asteroidDeliveries ?? [], waterLevelKm3: legacy.waterLevelKm3 ?? 0 }];
  }));
}

function normalizePlanets(raw: Record<string, PlanetState>): Record<string, PlanetState> {
  return Object.fromEntries(Object.entries(raw).map(([id, planet]) => {
    const composition = initialComposition(id);
    const isLegacyVenusDay = id === 'venus' && planet.solarDayEarthDays === 243;
    const hasLegacyHiddenVenusClouds = id === 'venus' && planet.terraformingPhase === 0
      && (planet.visualParams.cloudOpacity ?? 0) === 0;
    const vegetationCoverage = planet.vegetationCoveragePercent ?? (id === 'earth' ? 60 : 0);
    return [id, {
      ...planet,
      carbonDioxidePercent: planet.carbonDioxidePercent ?? composition.carbonDioxidePercent,
      nitrogenPercent: planet.nitrogenPercent ?? composition.nitrogenPercent,
      vegetationCoveragePercent: vegetationCoverage,
      solarDayEarthDays: isLegacyVenusDay ? 117 : planet.solarDayEarthDays,
      visualParams: {
        ...planet.visualParams,
        cloudOpacity: hasLegacyHiddenVenusClouds ? 1 : planet.visualParams.cloudOpacity ?? 0,
        greenOpacity: vegetationCoverage > 0 ? planet.visualParams.greenOpacity ?? 0 : 0,
        cityLightsIntensity: id === 'earth' || planet.population > 0
          ? planet.visualParams.cityLightsIntensity ?? 0 : 0,
        axisRotationDirection: 'prograde',
      },
    }];
  }));
}

function initialComposition(id: string): {
  carbonDioxidePercent: number;
  nitrogenPercent: number;
} {
  switch (id) {
    case 'earth': return { carbonDioxidePercent: 0.04, nitrogenPercent: 78 };
    case 'mars': return { carbonDioxidePercent: 95.32, nitrogenPercent: 2.7 };
    case 'venus': return { carbonDioxidePercent: 96.5, nitrogenPercent: 3.5 };
    default: return { carbonDioxidePercent: 0, nitrogenPercent: 0 };
  }
}
