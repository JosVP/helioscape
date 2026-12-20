import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import type { SerializedGameState, VenusSettlementTransitionState } from '@app/core/models';
import { GameStateService } from '../game-state.service';
import { createCloudSettlementTestRecord } from '../../testing/colonization-state-test-fixtures';
import { venusColonization } from '../../testing/colonization-test-data';
import { ColonizationService } from '../../systems/colonization.service';
import { SimulationYearCoordinatorService } from '../../systems/simulation-year-coordinator.service';
import { VenusSettlementTransitionService } from '../../systems/colonization/venus-settlement-transition.service';
import { configureColonizationTest } from '../../../features/planet-panel/colonization/colonization-panel.spec-helpers';

describe('live Venus descent', () => {
  it.each([
    { phaseId: 'venus_phase_3_wild', environment: 'surface' },
    { phaseId: 'venus_phase_4_water', environment: 'coastal' },
  ] as const)('completes a safe $environment descent when mirrors are operational', ({ phaseId, environment }) => {
    const stepped = runTerrestrialDescent(phaseId, false);
    const caughtUp = runTerrestrialDescent(phaseId, true);
    expect(caughtUp).toEqual(stepped);
    expect(stepped.colonization.venus.settlements['venus-live-cloud']).toMatchObject({
      kind: 'ordinary', regionId: 'venus_ishtar_highlands', environment,
      id: 'venus-live-cloud', foundedYear: 2033, primaryFocus: 'agriculture',
    });
  });

  it('reserves one destination, preserves civic identity and round-trips through arrival', () => {
    const stepped = runDescent(false);
    const caughtUp = runDescent(true);
    expect(caughtUp).toEqual(stepped);
    expect(stepped.colonization.venus.settlements['venus-live-cloud']).toMatchObject({
      kind: 'ordinary', id: 'venus-live-cloud', name: 'Aphrodite Reach',
      population: expect.any(Number), primaryFocus: 'agriculture', foundedYear: 2033,
      regionId: 'venus_aphrodite_basin', environment: 'underwater',
    });
    expect(stepped.colonization.venus.settlements['venus-live-cloud']?.population)
      .toBeGreaterThan(120_000);
    expect(stepped.colonization.venus.capitalSettlementId).toBe('venus-live-cloud');
    expect(stepped.colonization.venus.venusTransitions['venus-live-cloud']).toMatchObject({
      status: 'completed', completedYear: 2048, destinationEnvironment: 'underwater',
    });
    expect(stepped.colonization.venus.cloudSettlementOperatingStates)
      .not.toHaveProperty('venus-live-cloud');
  });

});

function runTerrestrialDescent(phaseId: 'venus_phase_3_wild' | 'venus_phase_4_water',
  catchUp: boolean): SerializedGameState {
  configureColonizationTest('venus');
  const game = TestBed.inject(GameStateService);
  const coordinator = TestBed.inject(SimulationYearCoordinatorService);
  TestBed.inject(ColonizationService);
  const transitions = TestBed.inject(VenusSettlementTransitionService);
  const terraforming = game.terraforming()['venus'];
  if (!terraforming) throw new Error('Expected Venus terraforming state');
  game.initPlanetTerraforming('venus', { ...terraforming, currentPhaseId: phaseId,
    completedPhaseIds: ['venus_phase_1_cooling', 'venus_phase_2_co2_removal', 'venus_phase_3_wild'],
    activeAlwaysAvailableIds: ['venus_aa_daynight_mirrors'] });
  if (phaseId === 'venus_phase_4_water') {
    game.updatePlanetEnvironment('venus', { waterCoveragePercent: 50 });
  }
  game.unlockTech('venus_cloud_settlement_descent');
  const city = createCloudSettlementTestRecord({ id: 'venus-live-cloud', name: 'Aphrodite Reach',
    foundedYear: 2033, population: 120_000 });
  const current = game.colonization();
  game.setColonizationState({ ...current, venus: { ...current.venus,
    settlements: { [city.id]: city }, capitalSettlementId: city.id,
    cloudSettlementOperatingStates: { [city.id]: 'natural_buoyancy' } } });
  const regionId = 'venus_ishtar_highlands';
  const evaluation = transitions.evaluate(city.id, 'terrestrial', regionId);
  expect(evaluation?.isExecutable).toBe(true);
  expect(evaluation?.destinationEnvironment).toBe(phaseId === 'venus_phase_3_wild' ? 'surface' : 'coastal');
  expect(transitions.plan(city.id, 'terrestrial', regionId)).toBe(true);
  expect(transitions.confirm(city.id)).toBe(true);
  game.hydrate(game.serialise());
  const capability = transitions.capabilities().find(item => item.path === 'terrestrial');
  if (!capability) throw new Error('Expected terrestrial transition capability');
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

function runDescent(catchUp: boolean): SerializedGameState {
  configureColonizationTest('venus');
  const game = TestBed.inject(GameStateService);
  const coordinator = TestBed.inject(SimulationYearCoordinatorService);
  TestBed.inject(ColonizationService);
  const transitions = TestBed.inject(VenusSettlementTransitionService);
  const terraforming = game.terraforming()['venus'];
  if (!terraforming) throw new Error('Expected Venus terraforming state');
  game.initPlanetTerraforming('venus', { ...terraforming, currentPhaseId: 'venus_phase_3_wild',
    completedPhaseIds: ['venus_phase_3_wild'], activeAlwaysAvailableIds: ['venus_aa_daynight_mirrors'] });
  game.updatePlanetEnvironment('venus', { waterCoveragePercent: 50 });
  game.unlockTech('venus_marine_habitats');
  const city = createCloudSettlementTestRecord({ id: 'venus-live-cloud', name: 'Aphrodite Reach',
    foundedYear: 2033, population: 120_000 });
  const second = createCloudSettlementTestRecord({ id: 'venus-second-cloud', name: 'Second Cloud',
    siteId: 'venus-cloud-site-south' });
  const current = game.colonization();
  game.setColonizationState({ ...current, venus: { ...current.venus,
    settlements: { [city.id]: city, [second.id]: second }, capitalSettlementId: city.id,
    cloudSettlementOperatingStates: { [city.id]: 'natural_buoyancy', [second.id]: 'natural_buoyancy' } } });
  const capability = venusColonization.cloudSettlements?.transitionCapabilities
    .find(item => item.path === 'marine');
  if (!capability) throw new Error('Expected marine transition capability');
  const planned = (): VenusSettlementTransitionState => ({
    capabilityId: capability.id, path: 'marine', status: 'planned',
    destinationRegionId: 'venus_aphrodite_basin', destinationEnvironment: 'underwater',
    committedYear: null, completionYear: null, completedYear: null, cost: capability.cost,
  });
  expect(transitions.plan(city.id, 'marine', 'venus_aphrodite_basin')).toBe(true);
  expect(transitions.plan(second.id, 'marine', 'venus_aphrodite_basin')).toBe(false);
  const committedYear = game.gameYear();
  const committed = (): VenusSettlementTransitionState => ({
    ...planned(), status: 'committed', committedYear,
    completionYear: committedYear + capability.durationYears,
  });
  const before = game.mercuryResources();
  expect(transitions.confirm(city.id), JSON.stringify(transitions.evaluate(city.id, 'marine',
    'venus_aphrodite_basin')?.reasons)).toBe(true);
  expect(game.commitVenusSettlementTransition(second.id, committed())).toBe(false);
  expect(game.mercuryResources()).toEqual({
    commonOre: before.commonOre - capability.cost.commonOre,
    rareMetals: before.rareMetals - capability.cost.rareMetals,
    polarVolatiles: before.polarVolatiles - capability.cost.polarVolatiles,
  });
  const afterCommit = game.mercuryResources();
  expect(transitions.plan(second.id, 'marine', 'venus_aphrodite_basin')).toBe(false);
  expect(game.commitVenusSettlementTransition(second.id, committed())).toBe(false);
  expect(game.mercuryResources()).toEqual(afterCommit);

  const committedSave = game.serialise();
  game.hydrate(committedSave);
  expect(game.colonization().venus.venusTransitions[city.id]).toEqual(committed());
  coordinator.activate();
  coordinator.synchronize();
  const completionYear = committedYear + capability.durationYears;
  for (let year = committedYear + 1; year <= completionYear; year += 1) {
    game.advanceYear();
    if (!catchUp) coordinator.synchronize();
  }
  if (catchUp) coordinator.synchronize();

  const completed = game.serialise();
  game.reset();
  game.hydrate(completed);
  return { ...game.serialise(), saveTimestamp: 0 };
}
