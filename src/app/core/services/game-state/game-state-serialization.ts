import type { SerializedGameState } from '@app/core/models';
import type { GameStateSignals } from './game-state-signals';

export function serializeGameState(s: GameStateSignals): SerializedGameState {
  return {
    saveTimestamp: Date.now(), gameYear: s.gameYear(), gameSpeed: s.gameSpeed(),
    simulationMonthOfYear: s.simulationMonthOfYear(),
    simulationMonthProgress: s.simulationMonthProgress(),
    pendingSimulationMonths: s.pendingSimulationMonths(),
    isPaused: s.isPaused(), isFirstPlaythrough: s.isFirstPlaythrough(),
    currentSaveSlot: s.currentSaveSlot(), planets: s.planets(), completedTechs: s.completedTechs(),
    completedResearchYears: s.completedResearchYears(), activeResearch: s.activeResearch(),
    arcLog: s.arcLog(), pendingFork: s.pendingFork(), planetUnlocks: s.planetUnlocks(),
    mercuryResources: s.mercuryResources(),
    mercuryReplenishmentTargets: s.mercuryReplenishmentTargets(),
    mercuryBuildings: s.mercuryBuildings(),
    mercuryBuildQueue: s.mercuryBuildQueue(), mercuryComponentDeliveries: s.mercuryComponentDeliveries(),
    europaImpactMission: s.europaImpactMission(), jovianExportNetworks: s.jovianExportNetworks(),
    venusNitrogenExportActivationYear: s.venusNitrogenExportActivationYear(),
    dysonPanelCount: s.dysonPanelCount(),
    dysonPanelsAwaitingLaunch: s.dysonPanelsAwaitingLaunch(),
    dysonPanelTier: s.dysonPanelTier(), dysonCoveragePercent: s.dysonCoveragePercent(),
    dysonEnergyWatts: s.dysonEnergyWatts(), kardashevLevel: s.kardashevLevel(),
    completedMilestones: s.completedMilestones(), naturalistCount: s.naturalistCount(),
    architectCount: s.architectCount(), colonistBonuses: s.colonistBonuses(),
    earthFlags: s.earthFlags(), cultureEventQueue: s.cultureEventQueue(),
    cultureEventHistory: s.cultureEventHistory(), bioPhases: s.bioPhases(),
    bioComposer: s.bioComposer(), europaState: s.europaState(), terraforming: s.terraforming(),
    colonization: s.colonization(),
    mercurySelectedZone: s.mercurySelectedZone(),
    mercurySelectedDestination: s.mercurySelectedDestination(), mercuryMiners: s.mercuryMiners(),
    mercurySlotStates: s.mercurySlotStates(), resourceReservations: s.resourceReservations(),
    mercuryPurchasedUpgrades: s.mercuryPurchasedUpgrades(),
    mercuryBuildingOverdriveTiers: s.mercuryBuildingOverdriveTiers(),
    mercuryStartingBuildStep: s.mercuryStartingBuildStep(),
    mercuryStartingBuildComplete: s.mercuryStartingBuildComplete(),
  };
}
