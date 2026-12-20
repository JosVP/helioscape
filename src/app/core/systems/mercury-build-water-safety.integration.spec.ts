import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import marsGeography from '../../../../public/data/ai/colonization/poc-geography/mars.json';
import type { PocGeographyMap } from '@app/core/models/colonization-geography.model';
import { DataService } from '@app/core/services/data.service';
import { getResearchOutpostMercuryComponent } from '@app/core/services/data/research-outpost-mercury-component';
import { preparedColonizationContracts } from '@app/core/testing/colonization-test-data';
import { makeTerraformingState } from './terraforming.service.spec-helpers';
import { setupMercuryYear } from './mercury-build-year.spec-fixtures';

describe('outpost delivery held for controlled water safety', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('retains the paid delivery across load and commissions it on a later safe arrival check', () => {
    const { state, origin, processor } = setupMercuryYear();
    const data = TestBed.inject(DataService);
    const catalogs = preparedColonizationContracts.outpostSites ?? [];
    const site = catalogs.find(catalog => catalog.planetId === 'mars')?.sites[0];
    if (!site) throw new Error('Missing Mars outpost');
    const originalComponent = data.getMercuryComponent.bind(data);
    vi.spyOn(data, 'getMercuryComponent').mockImplementation(id =>
      getResearchOutpostMercuryComponent(id, catalogs) ?? originalComponent(id));
    let safe = false;
    vi.spyOn(data, 'getColonizationPocGeography').mockImplementation(() => ({
      ...marsGeography, oceanHeightBands: { ...marsGeography.oceanHeightBands,
        [site.definition.regionId]: safe ? 6 : 4 },
    } as unknown as PocGeographyMap));
    state.completeMilestone('first_era_complete');
    state.unlockTech('earth_fusion_ignition_theory');
    state.unlockTech('moon_closed_loop_life_support');
    state.updateMercuryResources(site.project.commissioning.mercuryCost);
    const claim = { kind: 'research_outpost_commission' as const, funding: 'unfunded' as const,
      planetId: 'mars' as const, siteId: site.definition.id, projectId: 'project', outpostId: 'outpost',
      name: site.displayName, claimedYear: origin };
    expect(state.startResearchOutpostCommission(claim)).toBe(true);
    const paid = state.mercuryResources();
    const delivery = { id: 'delivery', componentId: site.componentId, targetPlanet: 'mars' as const,
      launchedYear: origin, launchedMonth: 0, arrivalYear: origin + 1, arrivalMonth: 0,
      projectId: claim.projectId, projectKind: 'research_outpost' as const };
    state.addMercuryComponentDelivery(delivery);
    const save = state.serialise();
    save.terraforming['mars'] = makeTerraformingState({
      controlledWater: { capPercent: 52, initialCoveragePercent: 0, initialVolumeKm3: 0, targetVolumeKm3: 1000 },
    });
    state.hydrate(save);
    processor.reconcileArrivals(origin + 1, 0);
    expect(state.mercuryComponentDeliveries()).toContainEqual(delivery);
    expect(state.colonization().mars.researchOutposts[claim.outpostId]).toBeUndefined();
    expect(state.mercuryResources()).toEqual(paid);

    state.hydrate(state.serialise());
    safe = true;
    processor.reconcileArrivals(origin + 1, 1);
    expect(state.mercuryComponentDeliveries()).not.toContainEqual(delivery);
    expect(state.colonization().mars.researchOutposts[claim.outpostId]?.establishedYear).toBe(origin + 1);
    expect(state.mercuryResources()).toEqual(paid);
    processor.reconcileArrivals(origin + 1, 2);
    expect(Object.keys(state.colonization().mars.researchOutposts)).toEqual([claim.outpostId]);
  });
});
