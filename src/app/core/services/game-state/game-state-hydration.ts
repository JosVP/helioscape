import type { SerializedGameState } from '@app/core/models';
import type { GameStateSignals } from './game-state-signals';
import {
  INITIAL_EUROPA, INITIAL_MINERS, INITIAL_RESERVATIONS, INITIAL_RESOURCES, INITIAL_YEAR,
} from './game-state.defaults';
import { syncPlanetPopulations } from './colonization-state.reducer';
import { createInitialEuropaImpactMission, createInitialJovianExportNetworks } from '@app/core/models';

export function resetGameState(signals: GameStateSignals, initialPlanets: SerializedGameState['planets'],
  initialUnlocks: SerializedGameState['planetUnlocks'],
  initialColonization: SerializedGameState['colonization']): void {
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
  signals.mercuryComponentDeliveries.set([]);
  signals.europaImpactMission.set(createInitialEuropaImpactMission());
  signals.jovianExportNetworks.set(createInitialJovianExportNetworks());
  signals.venusNitrogenExportActivationYear.set(null);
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
  signals.colonization.set(initialColonization);
  signals.mercurySelectedZone.set(null);
  signals.mercurySelectedDestination.set(null);
  signals.mercuryMiners.set({ ...INITIAL_MINERS, assignments: {} });
  signals.mercurySlotStates.set({});
  signals.resourceReservations.set({ ...INITIAL_RESERVATIONS });
  signals.mercuryPurchasedUpgrades.set([]);
  signals.mercuryOverdriveTier.set(0);
  signals.mercuryStartingBuildStep.set(0);
  signals.mercuryStartingBuildComplete.set(false);
}

export function hydrateGameState(signals: GameStateSignals, state: SerializedGameState): void {
  signals.gameYear.set(state.gameYear);
  signals.gameSpeed.set(state.gameSpeed);
  signals.isPaused.set(state.isPaused);
  signals.interactionLocked.set(false);
  signals.isFirstPlaythrough.set(state.isFirstPlaythrough);
  signals.currentSaveSlot.set(state.currentSaveSlot);
  signals.planets.set(state.planets);
  signals.completedTechs.set(state.completedTechs);
  signals.completedResearchYears.set(state.completedResearchYears);
  signals.activeResearch.set(state.activeResearch);
  signals.arcLog.set(state.arcLog);
  signals.pendingFork.set(state.pendingFork);
  signals.planetUnlocks.set(state.planetUnlocks);
  signals.mercuryResources.set(state.mercuryResources);
  signals.mercuryBuildings.set(state.mercuryBuildings);
  signals.mercuryBuildQueue.set(state.mercuryBuildQueue);
  signals.mercuryComponentDeliveries.set(state.mercuryComponentDeliveries);
  signals.europaImpactMission.set(state.europaImpactMission);
  signals.jovianExportNetworks.set(state.jovianExportNetworks);
  signals.venusNitrogenExportActivationYear.set(state.venusNitrogenExportActivationYear);
  signals.dysonPanelCount.set(state.dysonPanelCount);
  signals.dysonPanelsAwaitingLaunch.set(state.dysonPanelsAwaitingLaunch);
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
  signals.bioComposer.set(state.bioComposer);
  signals.europaState.set(state.europaState);
  signals.terraforming.set(state.terraforming);
  signals.colonization.set(state.colonization);
  signals.planets.set(syncPlanetPopulations(state.planets, state.colonization));
  signals.mercurySelectedZone.set(state.mercurySelectedZone);
  signals.mercurySelectedDestination.set(state.mercurySelectedDestination);
  signals.mercuryMiners.set(state.mercuryMiners);
  signals.mercurySlotStates.set(state.mercurySlotStates);
  signals.resourceReservations.set(state.resourceReservations);
  signals.mercuryPurchasedUpgrades.set(state.mercuryPurchasedUpgrades);
  signals.mercuryOverdriveTier.set(state.mercuryOverdriveTier);
  signals.mercuryStartingBuildStep.set(state.mercuryStartingBuildStep);
  signals.mercuryStartingBuildComplete.set(state.mercuryStartingBuildComplete);
}
