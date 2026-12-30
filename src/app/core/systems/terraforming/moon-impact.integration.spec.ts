import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CultureEventRequest, MercuryComponent, TerraformingChoiceDefinition, TerraformingData } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { currentSaveFixture } from '@app/core/services/save.spec-fixtures';
import { LogisticsService } from '../logistics.service';
import { makeTerraformingState } from '../terraforming.service.spec-helpers';
import { TerraformingEnvironmentService } from './terraforming-environment.service';
import { TerraformingEuropaEligibilityService } from './terraforming-europa-eligibility.service';
import { TerraformingProgressionService } from './terraforming-progression.service';
import { TerraformingVenusService } from './terraforming-venus.service';
import terraformingJson from '../../../../../public/data/terraforming.json';
import componentsJson from '../../../../../public/data/mercury-components.json';
import { EUROPA_REDIRECTION_COMPONENT_IDS, getEuropaRedirectionCost } from './terraforming-europa';

const terraforming = terraformingJson as TerraformingData;
const components = componentsJson as MercuryComponent[];

describe('Venus moon impact lifecycle', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it.each([
    ['callisto', 65, 90, 45, 60],
    ['ganymede', 70, 120, 60, 75],
  ] as const)('funds, launches, saves and applies %s impact', (source, transit, heating, minimum, maximum) => {
    const operational = new Set<string>();
    const events = new Subject<CultureEventRequest>();
    const received = vi.fn();
    events.subscribe(received);
    TestBed.configureTestingModule({ providers: [
      { provide: DataService, useValue: {
        getTerraformingPlanet: () => terraforming.planets.venus,
        getMercuryComponent: (id: string) => components.find(item => item.id === id),
        getCultureEvent: () => ({ id: 'ce_venus_moon_impact' }),
      } },
      { provide: DebugService, useValue: { crashEuropa: signal(false), enableTerraforming: signal(false) } },
      { provide: EventBusService, useValue: { cultureEventRequested$: events, terraformingPhaseChanged$: new Subject() } },
      { provide: LogisticsService, useValue: {
        isOperational: (moon: string, id: string) => operational.has(`${moon}:${id}`),
      } },
      { provide: TerraformingEuropaEligibilityService, useValue: {
        getImpactBlockers: () => [],
        getImpactCost: (choice: TerraformingChoiceDefinition) => getEuropaRedirectionCost(choice.cost,
          EUROPA_REDIRECTION_COMPONENT_IDS.map(id => components.find(item => item.id === id)?.cost),
          choice.europaImpactConfig?.costMultiplier),
      } },
      { provide: TerraformingProgressionService, useValue: { ensurePlanetStateSeeded: () => {} } },
      { provide: TerraformingEnvironmentService, useValue: {} },
    ] });
    const game = TestBed.inject(GameStateService);
    const save = currentSaveFixture(2040);
    save.mercuryResources = { commonOre: 1000, rareMetals: 1000, polarVolatiles: 1000 };
    save.terraforming['venus'] = makeTerraformingState({
      planetId: 'venus', currentPhaseId: 'venus_opening_decision',
    });
    game.hydrate(save);
    const system = TestBed.inject(TerraformingVenusService);
    system.commitMoonImpact(source);
    expect(game.europaImpactMission()).toMatchObject({ moonId: source, status: 'native' });
    expect(game.mercuryBuildQueue()).toHaveLength(3);
    const sampled = game.europaState();
    expect(sampled.venusOceanCoverageResult).toBeGreaterThanOrEqual(minimum);
    expect(sampled.venusOceanCoverageResult).toBeLessThanOrEqual(maximum);
    for (const component of game.mercuryBuildQueue()) operational.add(`${source}:${component.componentId}`);
    system.checkCrossPlanetFlows(2050);
    expect(game.europaImpactMission()).toMatchObject({ moonId: source, status: 'in_transit',
      departureYear: 2050, arrivalYear: 2050 + transit });
    game.hydrate(game.serialise());
    system.checkCrossPlanetFlows(2050 + transit);
    expect(game.europaImpactMission()).toMatchObject({ moonId: source, status: 'destroyed' });
    expect(game.planets()['venus'].temperatureCelsius).toBe(heating);
    expect(game.planets()['venus'].waterCoveragePercent).toBe(sampled.venusOceanCoverageResult);
    expect(game.planets()['venus'].solarDayEarthDays).toBe(sampled.venusSolarDayResult);
    expect(received).toHaveBeenCalledOnce();
    system.checkCrossPlanetFlows(2051 + transit);
    expect(game.planets()['venus'].temperatureCelsius).toBe(heating);
    expect(received).toHaveBeenCalledOnce();
  });
});
