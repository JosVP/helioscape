import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import planetsJson from '../../../../../public/data/planets.json';
import mercuryComponentsJson from '../../../../../public/data/mercury-components.json';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import terraformingJson from '../../../../../public/data/terraforming.json';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, MercuryComponent, PlanetData,
  PlanetTerraformingState, SettlementState, TerraformingData,
} from '@app/core/models';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { advanceVenusTransitions } from '@app/core/services/game-state/venus-transition-state.reducer';
import { ColonizationService } from '@app/core/systems/colonization.service';
import { VenusCloudSettlementService } from '@app/core/systems/colonization/venus-cloud-settlement.service';
import { ColonizationPanelComponent } from './colonization-panel.component';

const venus = venusJson as unknown as ColonizationPlanetDefinition;
const definitions = [marsJson, venusJson] as unknown as ColonizationPlanetDefinition[];
const terraforming = terraformingJson as unknown as TerraformingData;
const components = mercuryComponentsJson as unknown as MercuryComponent[];

describe('Europa-impact Venus interaction path', () => {
  let gameState: GameStateService;
  let uiState: ColonizationUiStateService;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [GameStateService, ColonizationService,
      VenusCloudSettlementService, ColonizationUiStateService,
      { provide: DataService, useValue: dataFake() }] });
    gameState = TestBed.inject(GameStateService);
    uiState = TestBed.inject(ColonizationUiStateService);
    TestBed.inject(ColonizationService);
    gameState.reset();
    gameState.initPlanetTerraforming('venus', europaTerraforming());
    gameState.updatePlanetEnvironment('venus', { waterCoveragePercent: 40,
      solarDayEarthDays: 15 });
    gameState.updateMercuryResources({ commonOre: 5000, rareMetals: 5000,
      polarVolatiles: 5000 });
    gameState.unlockTech('venus_marine_habitats');
    const state = gameState.colonization();
    const city = cloudSettlement();
    gameState.setColonizationState({ ...state, venus: { ...state.venus, isUnlocked: true,
      unlockedByPolicyId: 'venus_europa_impact_stabilized', unlockedSettlementTypes: ['cloud'],
      settlements: { [city.id]: city } } });
    uiState.activate('venus');
    uiState.selectSettlement('venus', city.id);
  });

  it('previews, commits, and completes a coherent marine conversion', () => {
    const fixture = TestBed.createComponent(ColonizationPanelComponent);
    fixture.componentRef.setInput('planetId', 'venus');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    host.querySelector<HTMLElement>('.colonization-settlement-detail__future summary')?.click();
    findButton(host, 'Marine / Submersible Conversion').click();
    fixture.detectChanges();
    findButton(host, 'Aphrodite Ocean Basin').click();
    fixture.detectChanges();
    expect(host.textContent).toContain('Current result');
    expect(host.textContent).toContain('submerged');
    expect(host.textContent).toContain('15 years');
    expect(host.textContent).toContain('Aphrodite remains one settlement');

    findButton(host, 'Save projection plan').click();
    fixture.detectChanges();
    findButton(host, 'Confirm transition').click();
    fixture.detectChanges();
    const confirm = host.querySelector<HTMLButtonElement>('app-confirm-dialog button');
    if (!confirm) throw new Error('Expected irreversible confirmation');
    confirm.click();
    fixture.detectChanges();
    const committed = gameState.colonization().venus.settlements['aphrodite'];
    expect(committed?.type).toBe('cloud');
    expect(committed?.transitionState?.status).toBe('committed');
    const completionYear = committed?.transitionState?.completionYear;
    if (completionYear === null || completionYear === undefined) {
      throw new Error('Expected completion year');
    }
    gameState.setColonizationState(advanceVenusTransitions(gameState.colonization(), completionYear));
    fixture.detectChanges();
    const completed = gameState.colonization().venus.settlements['aphrodite'];
    expect(completed).toMatchObject({ id: 'aphrodite', name: 'Aphrodite', type: 'marine',
      isCapital: true, regionId: 'venus_aphrodite_basin' });
    expect(completed?.population).toBeGreaterThan(300_000);
    expect(host.textContent).toContain('one continuous settlement');
  });
});

function findButton(host: HTMLElement, text: string): HTMLButtonElement {
  const button = [...host.querySelectorAll<HTMLButtonElement>('button')]
    .find((item) => item.textContent?.includes(text));
  if (!button) throw new Error(`Expected button: ${text}`);
  return button;
}

function cloudSettlement(): SettlementState {
  return { id: 'aphrodite', name: 'Aphrodite', planetId: 'venus', regionId: null,
    plannedRegionId: null, type: 'cloud', foundedYear: 2020, population: 300_000,
    growthAnchorPopulation: 300_000, growthAnchorYear: 2020, developmentStage: 'established',
    completedDevelopmentInvestments: 1, investedMercuryResources: { commonOre: 640,
      rareMetals: 110, polarVolatiles: 45 }, isCapital: true,
    cloudSettlementState: 'descent_planned', transitionState: null };
}

function europaTerraforming(): PlanetTerraformingState {
  return { planetId: 'venus', currentPhaseId: 'venus_phase_3_europa', phaseStartYear: 2033,
    effectivePhaseDuration: 35, activeChoiceIds: [], activeBoostIds: [],
    activeAlwaysAvailableIds: [], venusOpeningDecision: 'europa_impact', sliderValues: {},
    pendingPhaseEvent: null, firedPhaseEventIds: [], crossPlanetFlagsSet: [], completedPhaseIds: [],
    stateFlags: {}, dysonShadeInTransit: [], asteroidDeliveries: [], actionDeliveries: [],
    waterLevelKm3: 0 };
}

function dataFake(): object {
  return { getAllPlanets: () => planetsJson as unknown as PlanetData[],
    getAllColonizationPlanets: () => definitions,
    getColonizationPlanet: (id: 'mars' | 'venus') => id === 'venus' ? venus : definitions[0],
    getColonizationShared: () => sharedJson as unknown as ColonizationSharedData,
    getTransportUnlockNodeIds: () => [],
    getColonizationRegion: (_planetId: string, id: string) =>
      venus.regions.find((region) => region.id === id),
    getColonizationProjection: (_planetId: string, regionId: string, phaseId: string) =>
      venus.regions.find((region) => region.id === regionId)?.projections
        .find((projection) => projection.phaseId === phaseId),
    getTerraformingPlanet: (id: 'mars' | 'venus') => terraforming.planets[id],
    getMercuryComponent: (id: string) => components.find((component) => component.id === id),
    getMercuryDestination: () => ({ id: 'venus', displayName: 'Venus', transitYears: 1 }) };
}
