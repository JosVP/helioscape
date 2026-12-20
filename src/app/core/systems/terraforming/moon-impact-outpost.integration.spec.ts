import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PreparedResearchOutpostCommissionClaim } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { getResearchOutpostMercuryComponent } from '@app/core/services/data/research-outpost-mercury-component';
import { preparedColonizationContracts } from '@app/core/testing/colonization-test-data';
import { makeTerraformingState } from '../terraforming.service.spec-helpers';
import { setupMercuryYear } from '../mercury-build-year.spec-fixtures';

afterEach(() => {
  TestBed.resetTestingModule();
  vi.restoreAllMocks();
});

describe('Venus impact and Europa research', () => {
  it.each([
    ['europa', 'native', false], ['europa', 'destroyed', false],
    ['callisto', 'native', true], ['callisto', 'destroyed', true],
    ['ganymede', 'native', true], ['ganymede', 'destroyed', true],
  ] as const)('allows Europa outpost with %s %s: %s', (source, status, allowed) => {
    const { state, origin } = setupMercuryYear();
    const data = TestBed.inject(DataService);
    const catalogs = preparedColonizationContracts.outpostSites ?? [];
    const site = catalogs.find(catalog => catalog.planetId === 'europa')?.sites[0];
    if (!site) throw new Error('Missing Europa outpost');
    const getComponent = data.getMercuryComponent.bind(data);
    vi.spyOn(data, 'getMercuryComponent').mockImplementation(id =>
      getResearchOutpostMercuryComponent(id, catalogs) ?? getComponent(id));
    const saved = state.serialise();
    state.hydrate({ ...saved, mercuryBuildQueue: [],
      mercuryResources: { commonOre: 10000, rareMetals: 10000, polarVolatiles: 10000 },
      europaImpactMission: status === 'native'
        ? { moonId: source, status, destinationPlanetId: null, departureYear: null, arrivalYear: null }
        : { moonId: source, status, destinationPlanetId: 'venus', departureYear: origin - 70,
          arrivalYear: origin },
      europaState: { ...saved.europaState, impacted: status === 'destroyed' },
      terraforming: { ...saved.terraforming, venus: makeTerraformingState({
        planetId: 'venus', currentPhaseId: 'venus_opening_decision',
        venusOpeningDecision: 'europa_impact',
      }) },
    });
    state.completeMilestone('first_era_complete');
    state.unlockTech('earth_fusion_ignition_theory');
    state.unlockTech('moon_closed_loop_life_support');
    const claim: PreparedResearchOutpostCommissionClaim = {
      kind: 'research_outpost_commission', funding: 'unfunded',
      planetId: 'europa', siteId: site.definition.id,
      projectId: 'europa-test-project', outpostId: 'europa-test-outpost',
      name: site.displayName, claimedYear: origin,
    };
    const before = state.mercuryResources();
    expect(state.startResearchOutpostCommission(claim)).toBe(allowed);
    if (!allowed) {
      expect(state.mercuryResources()).toEqual(before);
      expect(state.mercuryBuildQueue()).toEqual([]);
    } else {
      expect(state.mercuryBuildQueue().some(item => item.projectId === claim.projectId)).toBe(true);
    }
  });
});
