import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import type { SerializedGameState } from '@app/core/models';
import { GameStateService } from '../game-state.service';
import { createCloudSettlementTestRecord, setVenusTestImpact } from '../../testing/colonization-state-test-fixtures';
import { ColonizationService } from '../../systems/colonization.service';
import { SimulationYearCoordinatorService } from '../../systems/simulation-year-coordinator.service';
import { VenusSettlementTransitionService } from '../../systems/colonization/venus-settlement-transition.service';
import { configureColonizationTest } from '../../../features/planet-panel/colonization/colonization-panel.spec-helpers';

const descentScenarios = [
  { environment: 'surface', phaseId: 'venus_phase_3_europa',
    regionId: 'venus_ishtar_highlands', path: 'terrestrial', research: 'venus_cloud_settlement_descent' },
  { environment: 'coastal', phaseId: 'venus_phase_bio',
    regionId: 'venus_ishtar_highlands', path: 'terrestrial', research: 'venus_cloud_settlement_descent' },
  { environment: 'underwater', phaseId: 'venus_phase_3_europa',
    regionId: 'venus_aphrodite_basin', path: 'marine', research: 'venus_marine_habitats' },
] as const;

describe('live moon-impact Venus descent', () => {
  it.each(descentScenarios)('completes $environment descent with exact save and catch-up equality', scenario => {
    const cityId = `venus-live-europa-${scenario.environment}-cloud`;
    const stepped = runDescent(scenario, cityId, false);
    const caughtUp = runDescent(scenario, cityId, true);
    expect(caughtUp).toEqual(stepped);
    expect(stepped.colonization.venus.settlements[cityId]).toMatchObject({
      kind: 'ordinary', id: cityId, environment: scenario.environment, regionId: scenario.regionId,
    });
    expect(stepped.colonization.venus.venusTransitions[cityId])
      .toMatchObject({ status: 'completed', destinationEnvironment: scenario.environment });
  });
});

type DescentScenario = (typeof descentScenarios)[number];

function runDescent(scenario: DescentScenario, cityId: string, catchUp: boolean): SerializedGameState {
  configureColonizationTest('venus');
  const game = TestBed.inject(GameStateService);
  const coordinator = TestBed.inject(SimulationYearCoordinatorService);
  TestBed.inject(ColonizationService);
  const transitions = TestBed.inject(VenusSettlementTransitionService);
  setVenusTestImpact(game, scenario.environment === 'surface' ? 'europa' : 'callisto');
  const terraforming = game.terraforming()['venus'];
  if (!terraforming) throw new Error('Expected Venus terraforming state');
  game.initPlanetTerraforming('venus', {
    ...terraforming, venusOpeningDecision: 'europa_impact', currentPhaseId: scenario.phaseId,
    completedPhaseIds: ['venus_phase_1_cooling', 'venus_phase_2_co2_removal', 'venus_phase_3_europa'],
    activeAlwaysAvailableIds: [],
  });
  game.unlockTech(scenario.research);
  const city = createCloudSettlementTestRecord({ id: cityId });
  const current = game.colonization();
  game.setColonizationState({ ...current, venus: { ...current.venus,
    settlements: { [city.id]: city }, capitalSettlementId: city.id,
    cloudSettlementOperatingStates: { [city.id]: 'natural_buoyancy' } } });
  expect(transitions.evaluate(city.id, scenario.path, scenario.regionId)?.isExecutable).toBe(true);
  expect(transitions.plan(city.id, scenario.path, scenario.regionId)).toBe(true);
  expect(transitions.confirm(city.id)).toBe(true);
  game.hydrate(game.serialise());
  const capability = transitions.capabilities().find(item => item.path === scenario.path);
  if (!capability) throw new Error('Expected Venus transition capability');
  coordinator.activate();
  coordinator.synchronize();
  const completionYear = game.gameYear() + capability.durationYears;
  for (let year = game.gameYear() + 1; year <= completionYear; year += 1) {
    game.advanceYear();
    if (!catchUp) coordinator.synchronize();
  }
  if (catchUp) coordinator.synchronize();
  const completed = game.serialise();
  game.reset();
  game.hydrate(completed);
  return { ...game.serialise(), saveTimestamp: 0 };
}
