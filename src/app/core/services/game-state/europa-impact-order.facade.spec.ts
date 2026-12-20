import { TestBed } from '@angular/core/testing';
import type { EuropaImpactConfig, MercuryComponent, TerraformingChoiceDefinition } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { makeTerraformingState } from '../../systems/terraforming.service.spec-helpers';
import { beforeEach, describe, expect, it } from 'vitest';
import { GameStateService } from '../game-state.service';
import { isCurrentSerializedGameState } from '../save-schema';
import { currentSaveFixture } from '../save.spec-fixtures';

const ids = ['europa_anchoring_network', 'europa_redirection_array', 'europa_guidance_fleet'] as const;
const europaConfig: EuropaImpactConfig = {
  moonId: 'europa', costMultiplier: 1, lifeAssessment: 'Life is unknown.',
  redirectionYears: 60, solarDayEarthDays: { min: 2, max: 8 }, coolingExtensionYears: 20,
  temperatureIncreaseCelsius: 60, atmospherePressureDeltaAtm: 5, waterCoveragePercent: { min: 40, max: 45 },
};
const choice: TerraformingChoiceDefinition = {
  id: 'venus_od_europa_impact', name: 'Impact', description: '', cost: { rareMetals: 10 },
  durationModifier: 1, isIrreversible: true, europaImpactConfig: europaConfig,
};
const callistoChoice: TerraformingChoiceDefinition = {
  ...choice, id: 'venus_od_callisto_impact',
  europaImpactConfig: { ...europaConfig, moonId: 'callisto', costMultiplier: 1.5,
    redirectionYears: 65, solarDayEarthDays: { min: 2, max: 6 },
    coolingExtensionYears: 35, temperatureIncreaseCelsius: 90, waterCoveragePercent: { min: 45, max: 60 } },
};

describe('Europa impact commitment', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function setup(lockedId?: string, impactChoice = choice) {
    const components: MercuryComponent[] = ids.map(id => ({
      id, displayName: id, description: '', buildTimeYears: 4, targetEffect: id,
      cost: { commonOre: 20, rareMetals: 30, polarVolatiles: 3 },
      unlockCondition: id === lockedId ? 'locked' : null, maxInstances: 1,
    }));
    TestBed.configureTestingModule({ providers: [
      { provide: DataService, useValue: {
        getTerraformingPlanet: () => ({ openingDecision: { choices: [impactChoice] } }),
        getMercuryComponent: (id: string) => components.find(component => component.id === id),
      } },
    ] });
    const game = TestBed.inject(GameStateService);
    const save = currentSaveFixture(2040);
    save.planets['mars'] = { ...save.planets['mars'], waterCoveragePercent: 0 };
    save.mercuryResources = { commonOre: 100, rareMetals: 200, polarVolatiles: 50 };
    save.terraforming['venus'] = makeTerraformingState({
      planetId: 'venus', currentPhaseId: 'venus_opening_decision',
    });
    save.terraforming['mars'] = makeTerraformingState({ controlledWater: {
      capPercent: 50, initialCoveragePercent: 0, initialVolumeKm3: 0, targetVolumeKm3: 1000,
    } });
    game.hydrate(save);
    return game;
  }

  it('funds the full order, stores outcomes and prevents cancellation', () => {
    const game = setup();
    expect(game.commitEuropaImpactOrder(3.5, 41)).toBe(true);
    expect(game.mercuryResources()).toEqual({ commonOre: 40, rareMetals: 100, polarVolatiles: 41 });
    expect(game.mercuryBuildQueue().map(entry => entry.componentId)).toEqual(ids);
    expect(game.mercuryBuildQueue().every(entry => entry.orderStarted)).toBe(true);
    expect(game.cancelMercuryQueueEntry(game.mercuryBuildQueue()[0].id)).toBe(false);
    expect(game.europaState().venusSolarDayResult).toBe(3.5);
    expect(game.europaState().venusOceanCoverageResult).toBe(41);
    expect(game.terraforming()['venus'].venusOpeningDecision).toBe('europa_impact');
    expect(isCurrentSerializedGameState(JSON.parse(JSON.stringify(game.serialise())))).toBe(true);
    expect(game.commitEuropaImpactOrder(4, 45)).toBe(false);
  });

  it('reuses and protects already paid hardware without charging it twice', () => {
    const game = setup();
    game.updateMercuryResources({ commonOre: -20, rareMetals: -30, polarVolatiles: -3 });
    game.enqueueMercuryComponent({ id: 'existing', componentId: ids[0], targetPlanet: 'europa',
      paidCost: { commonOre: 20, rareMetals: 30, polarVolatiles: 3 }, progressYears: 0, totalYears: 4 });
    expect(game.commitEuropaImpactOrder(4, 45)).toBe(true);
    expect(game.mercuryResources()).toEqual({ commonOre: 40, rareMetals: 100, polarVolatiles: 41 });
    expect(game.mercuryBuildQueue().map(entry => entry.componentId)).toEqual(ids);
    expect(game.cancelMercuryQueueEntry('existing')).toBe(false);
  });

  it('leaves resources, queue and outcomes unchanged if a required component is locked', () => {
    const game = setup(ids[1]);
    const before = game.serialise();
    expect(game.commitEuropaImpactOrder(4, 45)).toBe(false);
    expect({ ...game.serialise(), saveTimestamp: before.saveTimestamp }).toEqual(before);
  });

  it('rejects unsupported impact charges without spending resources or queuing equipment', () => {
    const game = setup(undefined, { ...choice, cost: { rareMetals: 10, mercuryComponents: 6 } });
    const before = game.serialise();
    expect(game.commitEuropaImpactOrder(4, 45)).toBe(false);
    expect({ ...game.serialise(), saveTimestamp: before.saveTimestamp }).toEqual(before);
  });

  it('does not spend resources reserved by other projects or ignore export commitments', () => {
    const game = setup();
    game.hydrate({ ...game.serialise(), resourceReservations:
      { commonOre: 0, rareMetals: 101, polarVolatiles: 0 } });
    const before = game.serialise();
    expect(game.commitEuropaImpactOrder(4, 45)).toBe(false);
    expect({ ...game.serialise(), saveTimestamp: before.saveTimestamp }).toEqual(before);
    game.hydrate({ ...before, resourceReservations: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 } });
    game.activateJovianExportNetwork('europa', 'mars', 2040, 40);
    expect(game.commitEuropaImpactOrder(4, 45)).toBe(false);
    expect(game.mercuryBuildQueue()).toEqual([]);
  });

  it('rejects impact after an outpost order without charging for hardware', () => {
    const game = setup();
    const state = game.colonization();
    const europa = state.outerWorldResearchOutposts.europa;
    game.setColonizationState({ ...state, outerWorldResearchOutposts: {
      ...state.outerWorldResearchOutposts, europa: { ...europa, researchOutpostProjects: {
        laboratory: { kind: 'outpost_construction', id: 'laboratory', outpostId: 'lab', siteId: 'site',
          name: 'Lab', planetId: 'europa', startedYear: 2040, requiredComponentId: 'kit',
          completedComponentIds: [], completedYear: null },
      } },
    } });
    const before = game.serialise();
    expect(game.commitEuropaImpactOrder(4, 45)).toBe(false);
    expect({ ...game.serialise(), saveTimestamp: before.saveTimestamp }).toEqual(before);
  });

  it('rejects Europa exports after impact commitment but keeps other moons available', () => {
    const game = setup();
    expect(game.commitEuropaImpactOrder(4, 45)).toBe(true);
    expect(game.activateJovianExportNetwork('europa', 'mars', 2040, 40)).toBe(false);
    expect(game.jovianExportNetworks().europa.destination).toBeNull();
    expect(game.activateJovianExportNetwork('callisto', 'mars', 2040, 40)).toBe(true);
    expect(game.activateJovianExportNetwork('ganymede', 'mars', 2040, 40)).toBe(true);
  });

  it('reserves only the selected impact moon and survives save/load', () => {
    const game = setup();
    const before = game.serialise();
    game.hydrate({ ...before,
      europaImpactMission: { moonId: 'callisto', status: 'native', destinationPlanetId: null,
        departureYear: null, arrivalYear: null },
      terraforming: { ...before.terraforming,
        venus: { ...before.terraforming['venus'], venusOpeningDecision: 'europa_impact' } },
    });

    expect(game.activateJovianExportNetwork('callisto', 'mars', 2040, 40)).toBe(false);
    expect(game.activateJovianExportNetwork('europa', 'mars', 2040, 40)).toBe(true);
    expect(game.activateJovianExportNetwork('ganymede', 'mars', 2040, 40)).toBe(true);
    const save = JSON.parse(JSON.stringify(game.serialise()));
    expect(isCurrentSerializedGameState(save)).toBe(true);
    game.hydrate(save);
    expect(game.europaImpactMission().moonId).toBe('callisto');
    expect(game.jovianExportNetworks().europa.destination).toBe('mars');
  });

  it('scales the complete Callisto mission once per resource, including paid equipment', () => {
    const game = setup(undefined, callistoChoice);
    game.updateMercuryResources({ commonOre: -20, rareMetals: -30, polarVolatiles: -3 });
    game.enqueueMercuryComponent({ id: 'existing', componentId: ids[0], targetPlanet: 'callisto',
      paidCost: { commonOre: 20, rareMetals: 30, polarVolatiles: 3 }, progressYears: 0, totalYears: 4 });
    expect(game.commitMoonImpactOrder('callisto', 3, 55)).toBe(true);
    expect(game.mercuryResources()).toEqual({ commonOre: 10, rareMetals: 50, polarVolatiles: 36 });
    expect(game.mercuryBuildQueue().map(entry => entry.targetPlanet)).toEqual(['callisto', 'callisto', 'callisto']);
    expect(game.cancelMercuryQueueEntry('existing')).toBe(false);
    expect(game.europaImpactMission().moonId).toBe('callisto');
    expect(game.terraforming()['venus'].crossPlanetFlagsSet).not.toContain('venus_hunt_for_life_unresolved');
  });
});
