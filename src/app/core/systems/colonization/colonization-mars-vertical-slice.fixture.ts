import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ColonizationService } from '../colonization.service';
import { DataService } from '../../services/data.service';
import { GameStateService } from '../../services/game-state.service';
import type { ColonyResourceCoverage } from '../../models/colonization-economy.model';
import type { FoundingRequest } from '../../models/colonization.model';
import type { MilestoneAchievement } from '../../models/colonization-milestone.model';
import { preparedColonizationContracts } from '../../testing/colonization-test-data';
import { buildColonizationAnnualInput } from './colonization-annual-input';
import { settleColonizationAnnualEconomy } from './colonization-annual-economy';
import { getPlanetEconomy } from './colonization-economy-snapshot';
import { buildHighlyDevelopedEconomyQuery } from './colonization-highly-developed';
import { configureAnnualScenario } from './colonization-annual-equivalence.fixtures';
import { getCurrentColonizationProjection } from './colonization-service-lookups';
import { foundingEnvironment, foundAndWait, growAndWait, launchAndWait }
  from './colonization-mars-vertical-slice.support.fixture';

export interface MarsVerticalSliceScenario {
  readonly game: GameStateService;
  readonly data: DataService;
  readonly miningSettlementId: string;
  readonly miningPopulation: number;
  readonly saved: ReturnType<GameStateService['serialise']>;
  readonly firstFoundingValid: boolean;
  readonly productionCoverage: ColonyResourceCoverage;
  readonly civilization: MilestoneAchievement | null;
  readonly terraformingCompletion: MilestoneAchievement | null;
}

export interface MarsDeficitOutcome {
  readonly unmet: Readonly<Record<'food' | 'minerals' | 'components', number>>;
  readonly population: number;
  readonly civilization: MilestoneAchievement | null;
}

export function prepareMarsVerticalSlice(): MarsVerticalSliceScenario {
  const { game } = configureAnnualScenario();
  const colonization = TestBed.inject(ColonizationService);
  const data = TestBed.inject(DataService);
  vi.spyOn(data, 'getColonizationContractDefinitions').mockReturnValue(preparedColonizationContracts);
  vi.spyOn(data, 'getColonizationSettlementFocuses')
    .mockReturnValue(preparedColonizationContracts.focuses);
  vi.spyOn(data, 'getColonizationRegion').mockImplementation((planetId, regionId) =>
    data.getColonizationPlanet(planetId).regions.find(region => region.id === regionId));

  const year = game.gameYear();
  const initial = game.colonization();
  game.setColonizationState({
    ...initial,
    mars: { ...initial.mars, settlements: {}, capitalSettlementId: null, fundedSupportCohorts: [] },
    venus: { ...initial.venus, settlements: {}, capitalSettlementId: null,
      fundedSupportCohorts: [], cloudSettlementOperatingStates: {} },
    earthSettlerPool: { ...initial.earthSettlerPool, availableSettlers: 75_020_000,
      allocations: [], firstUnlockYear: year, lastGrantYear: year },
  });
  const terraforming = game.terraforming()['mars'];
  if (!terraforming) throw new Error('Expected Mars terraforming state');
  game.initPlanetTerraforming('mars', { ...terraforming, currentPhaseId: 'mars_phase_1_warming',
    phaseStartYear: year - 1, effectivePhaseDuration: 1,
    activeChoiceIds: ['mars_p1_statite_mirrors'] });
  TestBed.flushEffects();
  game.updateMercuryResources({ commonOre: 1_000_000, rareMetals: 1_000_000,
    polarVolatiles: 1_000_000 });
  game.unlockTech('earth_fusion_drives');

  const firstRegion = data.getColonizationRegion('mars', 'mars_elysium');
  if (!firstRegion) throw new Error('Expected the authored Elysium founding region');
  const firstRequest: FoundingRequest = { planetId: 'mars', settlementId: 'mars-vertical-slice-agriculture',
    settlementName: 'First Meridian', regionId: firstRegion.id, environment: 'surface',
    primaryFocus: 'agriculture', settlers: 10_000, investmentPresetId: 'basic' };
  const firstFoundingValid = colonization.evaluateFounding(firstRequest).isValid;
  if (!firstFoundingValid) throw new Error('Expected an eligible Mars founding quote');
  foundAndWait(game, colonization, firstRequest);
  growAndWait(game, 'mars-growth', firstRequest.settlementId, 14_990_000);
  if (!colonization.activateSecondaryFocus('mars', firstRequest.settlementId, 'city')) {
    throw new Error('Could not activate the Agriculture/City secondary focus');
  }

  const miningRegion = firstRegion.neighborRegionIds.map(regionId =>
    data.getColonizationRegion('mars', regionId)).find(region => {
    if (!region) return false;
    const projection = getCurrentColonizationProjection(data, game.terraforming()['mars'],
      'mars', region.id);
    const environment = projection ? foundingEnvironment(projection.surfaceState) : null;
    return projection !== undefined && projection.mineralsStars >= 3 && environment !== null
      && colonization.evaluateFounding({ planetId: 'mars', settlementId: 'mars-vertical-slice-mining',
        settlementName: 'Second Meridian', regionId: region.id, environment,
        primaryFocus: 'mining', settlers: 10_000, investmentPresetId: 'basic' }).isValid;
  });
  if (!miningRegion) throw new Error('Expected an eligible adjacent Mars mining region');
  const miningProjection = getCurrentColonizationProjection(data, game.terraforming()['mars'],
    'mars', miningRegion.id);
  const miningEnvironment = miningProjection && foundingEnvironment(miningProjection.surfaceState);
  if (!miningProjection || !miningEnvironment) throw new Error('Expected an eligible mining projection');
  const miningRequest: FoundingRequest = { planetId: 'mars', settlementId: 'mars-vertical-slice-mining',
    settlementName: 'Second Meridian', regionId: miningRegion.id, environment: miningEnvironment,
    primaryFocus: 'mining', settlers: 10_000, investmentPresetId: 'basic' };
  foundAndWait(game, colonization, miningRequest);
  growAndWait(game, 'mars-mining-growth', miningRequest.settlementId, 9_990_000);

  const currentTerraforming = game.terraforming()['mars'];
  if (!currentTerraforming) throw new Error('Expected current Mars terraforming state');
  const futureTerraforming = { ...currentTerraforming, currentPhaseId: 'mars_phase_4_water',
    phaseStartYear: game.gameYear(), effectivePhaseDuration: 1_000,
    completedPhaseIds: ['mars_phase_1_warming', 'mars_phase_2_nitrogen', 'mars_phase_3_magnetic'] };
  const cityRegion = firstRegion.neighborRegionIds.map(regionId =>
    data.getColonizationRegion('mars', regionId)).find(region => {
    if (!region || region.id === miningRegion.id) return false;
    const future = getCurrentColonizationProjection(data, futureTerraforming, 'mars', region.id);
    const current = getCurrentColonizationProjection(data, currentTerraforming, 'mars', region.id);
    const environment = current ? foundingEnvironment(current.surfaceState) : null;
    return future !== undefined && future.habitabilityStars >= 3 && current !== undefined
      && environment !== null && colonization.evaluateFounding({
        planetId: 'mars', settlementId: 'mars-vertical-slice-city', settlementName: 'Third Meridian',
        regionId: region.id, environment, primaryFocus: 'city', settlers: 10_000,
        investmentPresetId: 'basic',
      }).isValid;
  });
  if (!cityRegion) throw new Error('Expected a reachable Mars region with future city production');
  const cityProjection = getCurrentColonizationProjection(data, currentTerraforming, 'mars', cityRegion.id);
  const cityEnvironment = cityProjection && foundingEnvironment(cityProjection.surfaceState);
  if (!cityEnvironment) throw new Error('Expected an eligible Mars city projection');
  const cityRequest: FoundingRequest = { planetId: 'mars', settlementId: 'mars-vertical-slice-city',
    settlementName: 'Third Meridian', regionId: cityRegion.id, environment: cityEnvironment,
    primaryFocus: 'city', settlers: 10_000, investmentPresetId: 'basic' };
  foundAndWait(game, colonization, cityRequest);
  growAndWait(game, 'mars-city-growth', cityRequest.settlementId, 9_990_000);

  const finalTerraforming = game.terraforming()['mars'];
  if (!finalTerraforming) throw new Error('Expected current Mars terraforming state');
  game.initPlanetTerraforming('mars', { ...finalTerraforming, currentPhaseId: 'mars_phase_4_water',
    phaseStartYear: game.gameYear(), effectivePhaseDuration: 1_000,
    completedPhaseIds: ['mars_phase_1_warming', 'mars_phase_2_nitrogen', 'mars_phase_3_magnetic'] });
  TestBed.flushEffects();

  const annualYear = game.gameYear() + 1;
  const input = buildColonizationAnnualInput(game.colonization(), annualYear, data,
    game.terraforming(), game.mercuryResources(), game.mercuryAvailableResources(), false);
  if (!input) throw new Error('Expected canonical Mars annual input');
  const annualResult = settleColonizationAnnualEconomy(input.query);
  if (annualResult.status !== 'ready' || !game.commitColonizationAnnualSettlement(input, annualResult)) {
    throw new Error('Could not commit the balanced Mars annual result');
  }
  const economy = buildHighlyDevelopedEconomyQuery(game.colonization(), 'mars', annualYear, data,
    game.terraforming());
  if (!economy) throw new Error('Expected live Mars milestone economy');
  const snapshot = getPlanetEconomy(economy);
  if (snapshot.status !== 'ready') throw new Error('Expected local Mars production snapshot');

  return {
    game, data, miningSettlementId: miningRequest.settlementId,
    miningPopulation: game.colonization().mars.settlements[miningRequest.settlementId]?.population ?? 0,
    saved: game.serialise(), firstFoundingValid,
    productionCoverage: snapshot.snapshot.productionCoverage,
    civilization: game.colonization().mars.milestoneHistory.civilizationAchievement,
    terraformingCompletion: game.colonization().mars.milestoneHistory.terraformingCompletionAchievement,
  };
}

export function expandMarsIntoDeficit(scenario: MarsVerticalSliceScenario): MarsDeficitOutcome {
  const { game, data, miningSettlementId } = scenario;
  const target = { kind: 'existing_settlement', planetId: 'mars', settlementId: miningSettlementId } as const;
  const quote = game.quoteSettlerTransport(target, 40_000_000);
  if (!quote || !game.reserveSettlerTransport('mars-deficit-growth', target, 40_000_000, quote)) {
    throw new Error('Could not reserve post-civilization Mars expansion');
  }
  launchAndWait(game, 'mars-deficit-growth');
  game.advanceYear();
  TestBed.tick();
  const resources = game.mercuryResources();
  game.updateMercuryResources({ commonOre: -resources.commonOre, rareMetals: -resources.rareMetals,
    polarVolatiles: -resources.polarVolatiles });
  let state = game.colonization();
  game.setColonizationState({ ...state, mars: { ...state.mars,
    reserves: { food: 0, minerals: 0, components: 0 } } });
  state = game.colonization();
  const currentResources = game.mercuryResources();
  game.updateMercuryResources({ commonOre: -currentResources.commonOre,
    rareMetals: -currentResources.rareMetals, polarVolatiles: -currentResources.polarVolatiles });
  game.setColonizationState({ ...state, mars: { ...state.mars,
    reserves: { food: 0, minerals: 0, components: 0 } } });
  const input = buildColonizationAnnualInput(game.colonization(), game.gameYear() + 1, data,
    game.terraforming(), game.mercuryResources(), game.mercuryAvailableResources(), false);
  if (!input) throw new Error('Expected annual input during resource deficit');
  const result = settleColonizationAnnualEconomy(input.query);
  if (result.status !== 'ready' || !game.commitColonizationAnnualSettlement(input, result)) {
    throw new Error('Could not commit post-civilization Mars deficit');
  }
  const mars = result.planets.find(planet => planet.planetId === 'mars');
  const population = game.colonization().mars.settlements[miningSettlementId]?.population;
  if (!mars || population === undefined) throw new Error('Expected post-expansion Mars state');
  return { unmet: mars.unmet, population,
    civilization: game.colonization().mars.milestoneHistory.civilizationAchievement };
}
