import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PreparedResearchOutpostCommissionClaim } from '@app/core/models';
import { configureColonizationTest } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';
import { getResearchOutpostMercuryComponent } from '../data/research-outpost-mercury-component';
import { DataService } from '../data.service';
import { GameStateService } from '../game-state.service';
import { hasValidOuterWorldOutpostReferences } from '../../models/colonization-outpost-state-references.validation';

const founding = {
  kind: 'ordinary_founding', planetId: 'mars', projectId: 'founding-project',
  settlementId: 'founding-city', settlementName: 'New City', regionId: 'mars_elysium',
  environment: 'surface', primaryFocus: 'agriculture', investmentPresetId: 'basic',
} as const;

describe('research outpost and settler identity reservations', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('prevents an outpost from taking a pending founding identity or future flight ID', () => {
    const { game, claim } = setup();
    const quote = game.quoteSettlerTransport(founding, 10_000);
    if (!quote) throw new Error('Expected founding quote');
    expect(game.reserveSettlerTransport('allocation', founding, 10_000, quote)).toBe(true);
    const before = snapshot(game);
    for (const id of ['founding-project', 'founding-city', 'allocation', 'settler-flight:allocation']) {
      expect(game.startResearchOutpostCommission({ ...claim, projectId: id })).toBe(false);
      expect(game.startResearchOutpostCommission({ ...claim, outpostId: id })).toBe(false);
      expect(snapshot(game)).toEqual(before);
    }
    expect(game.startResearchOutpostCommission(claim)).toBe(true);
  });

  it('prevents founding and transport identities from taking a pending outer-world outpost ID', () => {
    const { game, claim } = setup();
    expect(game.startResearchOutpostCommission(claim)).toBe(true);
    const before = snapshot(game);
    for (const id of [claim.projectId, claim.outpostId]) {
      expect(game.quoteSettlerTransport({ ...founding, settlementId: id }, 10_000)).toBeNull();
      expect(game.quoteSettlerTransport({ ...founding, projectId: id }, 10_000)).toBeNull();
    }
    const quote = game.quoteSettlerTransport(founding, 10_000);
    if (!quote) throw new Error('Expected non-conflicting founding quote');
    expect(game.reserveSettlerTransport(claim.outpostId, founding, 10_000, quote)).toBe(false);
    expect(snapshot(game)).toEqual(before);
    expect(game.reserveSettlerTransport('separate-allocation', founding, 10_000, quote)).toBe(true);
  });

  it('rejects a reservation whose eventual flight ID belongs to an outpost', () => {
    const { game, claim } = setup();
    expect(game.startResearchOutpostCommission({ ...claim, outpostId: 'settler-flight:allocation' }))
      .toBe(true);
    const quote = game.quoteSettlerTransport(founding, 10_000);
    if (!quote) throw new Error('Expected non-conflicting founding quote');
    const before = snapshot(game);
    expect(game.reserveSettlerTransport('allocation', founding, 10_000, quote)).toBe(false);
    expect(snapshot(game)).toEqual(before);
  });

  it('rejects saved outpost IDs that conflict with pending founding or flight identities', () => {
    const { game, claim } = setup();
    const quote = game.quoteSettlerTransport(founding, 10_000);
    if (!quote) throw new Error('Expected founding quote');
    expect(game.reserveSettlerTransport('allocation', founding, 10_000, quote)).toBe(true);
    expect(game.startResearchOutpostCommission(claim)).toBe(true);
    const state = game.colonization();
    const world = state.outerWorldResearchOutposts.jupiter;
    const project = world.researchOutpostProjects[claim.projectId];
    const catalogs = TestBed.inject(DataService).getColonizationContractDefinitions().outpostSites;
    expect(hasValidOuterWorldOutpostReferences(state, catalogs)).toBe(true);
    for (const id of ['founding-project', 'founding-city', 'allocation', 'settler-flight:allocation']) {
      const conflicting = { ...state, outerWorldResearchOutposts: { ...state.outerWorldResearchOutposts,
        jupiter: { ...world, researchOutpostProjects: { [project.id]: { ...project, outpostId: id } } } } };
      expect(hasValidOuterWorldOutpostReferences(conflicting, catalogs)).toBe(false);
    }
  });
});

function setup(): { game: GameStateService; claim: PreparedResearchOutpostCommissionClaim } {
  vi.spyOn(Date, 'now').mockReturnValue(1234);
  configureColonizationTest('mars');
  const game = TestBed.inject(GameStateService);
  const data = TestBed.inject(DataService);
  const catalogs = data.getColonizationContractDefinitions().outpostSites ?? [];
  const site = catalogs.find(catalog => catalog.planetId === 'jupiter')?.sites[0];
  if (!site) throw new Error('Expected Jupiter outpost site');
  const original = data.getMercuryComponent.bind(data);
  vi.spyOn(data, 'getMercuryComponent').mockImplementation(id =>
    getResearchOutpostMercuryComponent(id, catalogs) ?? original(id));
  game.completeMilestone('first_era_complete');
  game.unlockTech('earth_fusion_ignition_theory');
  game.unlockTech('moon_closed_loop_life_support');
  return { game, claim: {
    kind: 'research_outpost_commission', funding: 'unfunded',
    projectId: 'outer-project', outpostId: 'outer-outpost', planetId: 'jupiter',
    siteId: site.definition.id, name: site.displayName, claimedYear: game.gameYear(),
  } };
}

function snapshot(game: GameStateService): ReturnType<GameStateService['serialise']> {
  return { ...game.serialise(), saveTimestamp: 0 };
}
