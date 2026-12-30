import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import type { PlanetData, PlanetState, ResourceStore } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import { MercuryLogisticsCatalogService } from '@app/core/systems/mercury-logistics-catalog.service';
import { vi } from 'vitest';
import { PlanetPanelComponent } from './planet-panel.component';
import { marsColonization as marsJson, preparedColonizationContracts } from '@app/core/testing/colonization-test-data';
import marsPocMap from '../../../../public/data/ai/colonization/poc-geography/mars.json';
import sharedJson from '../../../../public/data/colonization/shared.json';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import venusPocMap from '../../../../public/data/ai/colonization/poc-geography/venus.json';
import terraformingJson from '../../../../public/data/terraforming.json';
import type { ColonizationPlanetDefinition, ColonizationSharedData, ColonizationState,
  PlanetColonizationState, TerraformingData } from '@app/core/models';
import type { ColonizationActionEvaluation } from '@app/core/models/colonization-action.model';
import { ColonizationService } from '@app/core/systems/colonization.service';
import { parsePocGeographyMap } from '@app/core/models/colonization-poc-geography.validation';
import { NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER, NOOP_SIMULATION_YEAR_COORDINATOR_PROVIDER }
  from '@app/core/systems/simulation-test-providers';
import { createInitialOuterResearchOutposts } from '@app/core/models/colonization-outpost-world';

export function makePlanetState(overrides: Partial<PlanetState> = {}): PlanetState {
  return {
    id: 'earth', atmospherePressure: 1, temperatureCelsius: 15, terraformingPhase: 0,
    terraformingProgress: 0, terraformingChoices: {}, lockedOutChoices: [],
    population: 1_000_000, hasBiodome: false, visualParams: {} as PlanetState['visualParams'],
    terraformStartYear: 2033, terraformEndYear: 2133, ...overrides,
  } as PlanetState;
}

function makePlanetData(id: string, phases: PlanetData['phases']): PlanetData {
  return {
    id: id as PlanetData['id'], displayName: id.charAt(0).toUpperCase() + id.slice(1),
    dossier: {
      subtitle: 'Test world', summary: 'Test dossier.', systemDesignation: 'SOL-X',
      gravityEarthG: 1, magneticFieldPercent: 50, radiationLevel: 'Low', radiationIndex: 0.1,
      terraformingStage: 0, stageLabels: ['Rock', 'Air', 'Water', 'Life', 'Civilisation'],
      stageIcons: Array.from({ length: 5 }, () => '/assets/ai/svg/icons/terraforming-stage-bare.svg'),
      nextMilestone: 'Test milestone', currentProject: {
        name: 'Test project', description: 'Test project description.', progressPercent: 25,
        remainingYears: 10, energyGw: 1,
      },
    },
    unlock: id === 'earth' ? { type: 'start_unlocked' } : { type: 'year', year: 2100 },
    initialState: {
      atmospherePressure: 0, temperatureCelsius: 0, terraformingPhase: 0, axisSpinSpeed: 1,
      axisRotationDirection: 'prograde', cloudOpacity: 0, cloudRotationSpeed: 0,
      atmosphereColor: '#000000', atmosphereDensity: 0,
    },
    visual: { baseColor: '#000000', layerTextures: {}, waterSpotUvs: [], greenSpotUvs: [] },
    phases,
  };
}

export const planetsSignal = signal<Record<string, PlanetState>>({});
export const earthFlagsSignal = signal<Record<string, boolean>>({});
const terraformingSignal = signal<Record<string, unknown>>({});
const gameYearSignal = signal(2033);
export const timelineRevisionSignal = signal(0);
const phases = [{ displayName: 'Barren', description: 'Test phase.' }];
const planetDataMap: Record<string, PlanetData> = {
  earth: makePlanetData('earth', phases), mars: makePlanetData('mars', phases),
  venus: makePlanetData('venus', phases), jupiter: makePlanetData('jupiter', phases),
};
const mockTerraformingService = { getConditions: vi.fn(() => null) };
const blockedColonizationEvaluation: ColonizationActionEvaluation = {
  isValid: false, reason: 'settlers_require_transport',
  reasonLabel: 'Settlers must arrive on a funded Earth transport flight.',
  mercuryCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
  baseMercuryCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
  durationYears: 0, isAdjacent: false,
};
const emptyColonizationPlanet = (planetId: 'mars' | 'venus'): PlanetColonizationState => ({
  planetId, isUnlocked: false, unlockedByPolicyId: null, unlockedSettlementTypes: [],
  earthSettlerTransits: [], fundedSupportCohorts: [],
  settlements: {}, capitalSettlementId: null, terminatorCities: {}, terminatorProjects: {},
  terminatorRelocation: null,
  researchOutposts: {},
  researchOutpostProjects: {},
  reserves: { food: 0, minerals: 0, components: 0 },
  milestoneHistory: {
    civilizationAchievement: null, terraformingCompletionAchievement: null,
    highlyDevelopedSettlementYears: {},
  },
  cloudSettlementOperatingStates: {}, venusTransitions: {}, commitments: [], lastSimulatedYear: 2033,
  lastProjectionPhaseId: null, completedTransitionIds: [],
  cloudSettlementProjects: {},
  historicalFacts: { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
    formerCapitalSettlementIds: [], capitalOvertaking: null },
});
const colonizationSignal = signal<ColonizationState>({
  mars: emptyColonizationPlanet('mars'), venus: emptyColonizationPlanet('venus'),
  earthSettlerPool: { availableSettlers: 0, allocations: [],
    firstUnlockYear: null, lastGrantYear: null }, annualResourceLedger: null,
  outerWorldResearchOutposts: createInitialOuterResearchOutposts(),
});
const mercuryAvailableSignal = signal({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 });
const marsDefinition = marsJson as unknown as ColonizationPlanetDefinition;
const venusDefinition = venusJson as unknown as ColonizationPlanetDefinition;
const geography = {
  mars: parsePocGeographyMap(marsPocMap, marsDefinition),
  venus: parsePocGeographyMap(venusPocMap, venusDefinition),
};

export function setup(): ComponentFixture<PlanetPanelComponent> {
  TestBed.configureTestingModule({
    imports: [PlanetPanelComponent],
    providers: [
      { provide: GameStateService, useValue: {
        gameYear: gameYearSignal.asReadonly(), planets: planetsSignal.asReadonly(),
        timelineRevision: timelineRevisionSignal.asReadonly(),
        terraforming: terraformingSignal.asReadonly(), earthFlags: earthFlagsSignal.asReadonly(),
        europaState: () => ({ impacted: false }),
        colonization: colonizationSignal.asReadonly(),
        mercuryAvailableResources: mercuryAvailableSignal.asReadonly(),
        getMercuryPaymentMultiplier: () => 1,
        quoteMercuryPayment: (cost: Partial<ResourceStore>) =>
          ({ commonOre: 0, rareMetals: 0, polarVolatiles: 0, ...cost }),
        completedTechs: signal<string[]>([]).asReadonly(),
        completedMilestones: signal<string[]>([]).asReadonly(),
        mercuryBuildQueue: signal([]).asReadonly(),
        mercuryComponentDeliveries: signal([]).asReadonly(),
        startResearchOutpostCommission: vi.fn(() => false),
      } },
      { provide: DataService, useValue: {
        getResearchNodesForPlanet: () => [],
        getPlanet: (id: string) => planetDataMap[id],
        getMoonData: () => undefined,
        getMercuryDestination: (id: string) => ({ id, displayName: id, transitYears: 1 }),
        getAllMercuryComponents: () => [
          { id: 'skyhook', displayName: 'Skyhook',
            logistics: { section: 'orbital', order: 1, operationalLabel: 'Operational' } },
          { id: 'mass_driver', displayName: 'Mass Driver',
            logistics: { section: 'surface', order: 1, operationalLabel: 'Operational' } },
        ],
        getColonizationPlanet: (id: 'mars' | 'venus') =>
          (id === 'venus' ? venusDefinition : marsDefinition),
        getAllColonizationPlanets: () => [marsDefinition, venusDefinition],
        getColonizationPocGeography: (id: 'mars' | 'venus') => geography[id],
        getColonizationShared: () => sharedJson as unknown as ColonizationSharedData,
        getColonizationContractDefinitions: () => preparedColonizationContracts,
        getColonizationSettlementFocuses: () => preparedColonizationContracts.focuses,
        getTransportUnlockNodeIds: () => [],
        getTerraformingPlanet: (id: 'mars' | 'venus') =>
          (terraformingJson as unknown as TerraformingData).planets[id],
      } },
      { provide: ColonizationService, useValue: {
        evaluateFounding: vi.fn(() => blockedColonizationEvaluation),
        evaluateDevelopment: vi.fn(() => blockedColonizationEvaluation),
        startFounding: vi.fn(() => false),
        startDevelopment: vi.fn(() => false),
      } },
      { provide: TerraformingService, useValue: mockTerraformingService },
      { provide: MercuryLogisticsCatalogService, useValue: { getEligibleComponents: () => [
        { id: 'skyhook', displayName: 'Skyhook',
          logistics: { section: 'orbital', order: 1, operationalLabel: 'Operational' } },
        { id: 'mass_driver', displayName: 'Mass Driver',
          logistics: { section: 'surface', order: 1, operationalLabel: 'Operational' } },
      ] } },
      NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER,
      NOOP_SIMULATION_YEAR_COORDINATOR_PROVIDER,
    ],
  });
  const fixture = TestBed.createComponent(PlanetPanelComponent);
  fixture.detectChanges();
  return fixture;
}

export function resetPlanetPanelTestState(): void {
  planetsSignal.set({});
  earthFlagsSignal.set({});
  terraformingSignal.set({});
  gameYearSignal.set(2033);
  timelineRevisionSignal.set(0);
  TestBed.resetTestingModule();
}
