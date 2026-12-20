import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  ResearchOutpostConstructionProject, ResearchOutpostPlanetId, ResearchOutpostRecord, SerializedGameState,
} from '@app/core/models';
import { GameLoopService } from '../services/game-loop.service';
import type { PreparedResearchOutpostCommissionClaim } from '../models/colonization-prepared-outpost-claim.model';
import { DataService } from '../services/data.service';
import { GameStateService } from '../services/game-state.service';
import { isCurrentSerializedGameState } from '../services/save-schema';
import { getResearchOutpostWorldState } from '../models/colonization-outpost-world';
import { preparedColonizationContracts } from '../testing/colonization-test-data';
import { getResearchOutpostMercuryComponent } from '../services/data/research-outpost-mercury-component';
import { advanceMercuryMonths, drainMercuryMonths, queueMercuryMonths, setupMercuryYear }
  from './mercury-build-year.spec-fixtures';

afterEach(() => {
  TestBed.resetTestingModule();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

beforeEach(() => {
  vi.spyOn(Math, 'random').mockReturnValue(0.5);
});

describe('Mercury real research outpost completion chronology', () => {
  it('matches stepped save hydration with coalesced fabrication, transit and commissioning', () => {
    const stepped = runCommissioning(true);
    const coalesced = runCommissioning(false);
    expect(coalesced.state).toEqual(stepped.state);
    expect(stepped.project.completedComponentIds).toEqual([stepped.componentId]);
    expect(stepped.project.completedYear).toBe(stepped.outpost.establishedYear);
    expect(stepped.outpost.population).toBe(100);
    expect(stepped.outpost.findings[0]?.dueYear).toBe(stepped.outpost.establishedYear + 35);
    expect(stepped.state.mercuryBuildQueue).toEqual([]);
    expect(stepped.state.mercuryComponentDeliveries).toEqual([]);
  });

  it('delivers an outer-world outpost through its POC Mercury destination', () => {
    const stepped = runCommissioning(true, 'jupiter');
    const coalesced = runCommissioning(false, 'jupiter');
    expect(coalesced.state).toEqual(stepped.state);
    expect(stepped.outpost.planetId).toBe('jupiter');
    expect(stepped.outpost.population).toBe(100);
    expect(stepped.state.planets['jupiter']?.population).toBe(100);
    expect(stepped.state.mercuryBuildQueue).toEqual([]);
    expect(stepped.state.mercuryComponentDeliveries).toEqual([]);
  });

  it.each(['saturn', 'uranus', 'neptune'] as const)(
    'delivers a %s outpost through its POC Mercury destination',
    planetId => {
      const stepped = runCommissioning(true, planetId);
      const coalesced = runCommissioning(false, planetId);
      expect(coalesced.state).toEqual(stepped.state);
      expect(stepped.outpost.planetId).toBe(planetId);
      expect(stepped.outpost.population).toBe(100);
      expect(stepped.state.planets[planetId]?.population).toBe(100);
      expect(stepped.project.completedYear).toBe(stepped.outpost.establishedYear);
      const base = preparedColonizationContracts.outpostSites
        ?.find(catalog => catalog.planetId === planetId)?.sites[0]?.project.discoveryDelayYears;
      expect(stepped.outpost.findings[0]?.dueYear).toBe(stepped.outpost.establishedYear + (base ?? 0));
      expect(stepped.state.mercuryBuildQueue).toEqual([]);
      expect(stepped.state.mercuryComponentDeliveries).toEqual([]);
    }
  );

  it.each(['europa', 'enceladus'] as const)(
    'fabricates and delivers the separately funded %s moon outpost across save/load',
    planetId => {
      const stepped = runCommissioning(true, planetId);
      const coalesced = runCommissioning(false, planetId);
      expect(coalesced.state).toEqual(stepped.state);
      expect(stepped.outpost.planetId).toBe(planetId);
      expect(stepped.outpost.population).toBe(100);
      expect(stepped.project.completedYear).toBe(stepped.outpost.establishedYear);
      expect(isCurrentSerializedGameState(JSON.parse(JSON.stringify(stepped.state)))).toBe(true);
      expect(stepped.state.mercuryBuildQueue).toEqual([]);
      expect(stepped.state.mercuryComponentDeliveries).toEqual([]);
    },
  );

  it('does not fabricate while paused and resumes through real Mercury chronology', () => {
    vi.useFakeTimers();
    const { state, origin } = setupMercuryYear(1);
    vi.spyOn(Date, 'now').mockRestore();
    while (state.mercuryBuildQueue().length > 0) state.shiftMercuryBuildQueue();
    const data = TestBed.inject(DataService);
    const originalComponent = data.getMercuryComponent.bind(data);
    const catalogs = preparedColonizationContracts.outpostSites ?? [];
    vi.spyOn(data, 'getMercuryComponent').mockImplementation(id =>
      getResearchOutpostMercuryComponent(id, catalogs) ?? originalComponent(id));
    const site = catalogs.find(catalog => catalog.planetId === 'mars')?.sites[0];
    if (!site) throw new Error('Expected the prepared Mars outpost POC site');

    state.completeMilestone('first_era_complete');
    state.unlockTech('earth_fusion_ignition_theory');
    state.unlockTech('moon_closed_loop_life_support');
    state.updateMercuryResources(site.project.commissioning.mercuryCost);
    const claim: PreparedResearchOutpostCommissionClaim = {
      kind: 'research_outpost_commission', funding: 'unfunded',
      projectId: 'paused-outpost-project', outpostId: 'paused-outpost',
      planetId: 'mars', siteId: site.definition.id, claimedYear: origin, name: site.displayName,
    };
    expect(state.startResearchOutpostCommission(claim)).toBe(true);

    const loop = TestBed.inject(GameLoopService);
    loop.start();
    const progress = state.mercuryBuildQueue()[0]?.progressYears;
    vi.advanceTimersByTime(loop.tickMs() * 3);
    TestBed.tick();
    expect(state.mercuryBuildQueue()[0]?.progressYears).toBe(progress);
    expect(state.colonization().mars.researchOutposts[claim.outpostId]).toBeUndefined();

    loop.resume();
    vi.advanceTimersByTime(loop.tickMs() * 12);
    TestBed.tick();
    expect(state.colonization().mars.researchOutposts[claim.outpostId]?.establishedYear).toBeGreaterThan(origin);
  });
});

function runCommissioning(hydrateEachYear: boolean, planetId: ResearchOutpostPlanetId = 'mars'): {
  readonly state: SerializedGameState;
  readonly componentId: string;
  readonly project: ResearchOutpostConstructionProject;
  readonly outpost: ResearchOutpostRecord;
} {
  const { state, origin } = setupMercuryYear(1);
  while (state.mercuryBuildQueue().length > 0) state.shiftMercuryBuildQueue();
  const data = TestBed.inject(DataService);
  const originalComponent = data.getMercuryComponent.bind(data);
  const catalogs = preparedColonizationContracts.outpostSites ?? [];
  vi.spyOn(data, 'getMercuryComponent').mockImplementation(id =>
    getResearchOutpostMercuryComponent(id, catalogs) ?? originalComponent(id));
  const site = catalogs.find(catalog => catalog.planetId === planetId)?.sites[0];
  if (!site) throw new Error(`Expected the prepared ${planetId} outpost POC site`);

  state.completeMilestone('first_era_complete');
  state.unlockTech('earth_fusion_ignition_theory');
  state.unlockTech('moon_closed_loop_life_support');
  state.updateMercuryResources(site.project.commissioning.mercuryCost);
  const claim: PreparedResearchOutpostCommissionClaim = {
    kind: 'research_outpost_commission', funding: 'unfunded',
    projectId: 'chronology-outpost-project', outpostId: 'chronology-outpost',
    planetId, siteId: site.definition.id, claimedYear: origin, name: site.displayName,
  };
  if (!state.startResearchOutpostCommission(claim)) {
    throw new Error('Expected the outpost project to fund and enter Mercury fabrication');
  }
  TestBed.tick();
  const destination = data.getMercuryDestination(planetId);
  if (!destination) throw new Error(`Expected Mercury delivery support for "${planetId}"`);
  const elapsedYears = site.project.commissioning.durationYears + destination.transitYears + 1;
  if (hydrateEachYear) advanceHydratedYears(state, elapsedYears);
  else {
    queueMercuryMonths(state, elapsedYears * 12);
    drainMercuryMonths();
  }

  const world = getResearchOutpostWorldState(state.colonization(), planetId);
  const project = world.researchOutpostProjects[claim.projectId];
  const outpost = world.researchOutposts[claim.outpostId];
  if (!project || !outpost) throw new Error('Expected actual Mercury delivery to commission the outpost');
  const saved = state.serialise();
  state.reset();
  state.hydrate(saved);
  TestBed.tick();
  expect(state.serialise()).toEqual(saved);
  const result = {
    state: structuredClone(saved),
    componentId: site.componentId,
    project: structuredClone(project),
    outpost: structuredClone(outpost),
  };
  TestBed.resetTestingModule();
  return result;
}

function advanceHydratedYears(state: GameStateService, years: number): void {
  for (let year = 0; year < years; year += 1) {
    advanceMercuryMonths(state, 12);
    const saved = state.serialise();
    state.reset();
    state.hydrate(saved);
    TestBed.tick();
  }
}
