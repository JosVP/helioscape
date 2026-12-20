import { describe, expect, it } from 'vitest';
import marsOutposts from '../../../../public/data/ai/colonization/outposts/mars.json';
import venusOutposts from '../../../../public/data/ai/colonization/outposts/venus.json';
import jupiterOutposts from '../../../../public/data/ai/colonization/outposts/jupiter.json';
import saturnOutposts from '../../../../public/data/ai/colonization/outposts/saturn.json';
import uranusOutposts from '../../../../public/data/ai/colonization/outposts/uranus.json';
import neptuneOutposts from '../../../../public/data/ai/colonization/outposts/neptune.json';
import { isResearchOutpostSiteDefinition } from './colonization-site.validation';
import { isResearchOutpostProjectDefinition } from './colonization-special-project.validation';
import { isPreparedResearchOutpostPlanetData } from './colonization-prepared-outpost.validation';

describe('prepared research outpost data', () => {
  it('loads provisional per-planet sites with fixed staff, approved price bands and one-shot findings', () => {
    expect(isResearchOutpostSiteDefinition(marsOutposts.sites[0].definition)).toBe(true);
    expect(isResearchOutpostProjectDefinition(marsOutposts.sites[0].project)).toBe(true);
    expect(isPreparedResearchOutpostPlanetData(marsOutposts)).toBe(true);
    expect(isPreparedResearchOutpostPlanetData(venusOutposts)).toBe(true);
    for (const outerCatalog of [jupiterOutposts, saturnOutposts, uranusOutposts, neptuneOutposts]) {
      expect(isPreparedResearchOutpostPlanetData(outerCatalog)).toBe(true);
      expect(outerCatalog.purpose).toBe('poc');
      expect(outerCatalog.destination.purpose).toBe('poc');
      expect(outerCatalog.sites[0].deploymentPlatform).not.toBe('surface_outpost');
    }
    expect(marsOutposts.purpose).toBe('poc');
    expect(marsOutposts.sites[0].project.population).toBe(100);
    expect(marsOutposts.sites[0].project.discoveryDelayYears).toBe(35);
    expect(marsOutposts.sites[0].project.commissioning).toEqual({
      mercuryCost: { commonOre: 120, rareMetals: 180, polarVolatiles: 40 }, durationYears: 6,
    });
    expect(venusOutposts.sites[0].project.commissioning).toEqual({
      mercuryCost: { commonOre: 200, rareMetals: 300, polarVolatiles: 70 }, durationYears: 9,
    });
  });

  it.each([
    { ...marsOutposts, purpose: 'production' },
    { ...marsOutposts, planetId: 'venus' },
    { ...marsOutposts, sites: [] },
    { ...marsOutposts, sites: new Array(1) },
    { ...marsOutposts, sites: [null] },
    { ...marsOutposts, sites: [{ ...marsOutposts.sites[0], displayName: '' }] },
    { ...marsOutposts, sites: [{ ...marsOutposts.sites[0], componentId: '' }] },
    { ...marsOutposts, sites: [{ ...marsOutposts.sites[0], componentIcon: '' }] },
    { ...marsOutposts, sites: [{ ...marsOutposts.sites[0], position: { latitudeDegrees: 91, longitudeDegrees: 0 } }] },
    { ...marsOutposts, sites: [{ ...marsOutposts.sites[0], includedSupportNeeds: {
      foodTonnesPerYear: 0, componentsTonnesPerYear: 1,
    } }] },
    { ...marsOutposts, sites: [{ ...marsOutposts.sites[0],
      project: { ...marsOutposts.sites[0].project, population: 99 },
    }] },
    { ...marsOutposts, sites: [{ ...marsOutposts.sites[0],
      project: { ...marsOutposts.sites[0].project, discoveryDelayYears: 59 },
    }] },
    { ...marsOutposts, sites: [{ ...marsOutposts.sites[0],
      findings: marsOutposts.sites[0].findings.map((finding, index) => index === 1
        ? { ...finding, yearsAfterCommissioning: 40 } : finding),
    }] },
    { ...marsOutposts, sites: [{ ...marsOutposts.sites[0],
      findings: marsOutposts.sites[0].findings.map((finding, index) => index === 0
        ? { ...finding, cultureEventId: 'wrong-event' } : finding),
    }] },
  ])('rejects incomplete or inconsistent outpost data: %j', value => {
    expect(isPreparedResearchOutpostPlanetData(value)).toBe(false);
  });

  it('rejects duplicate site and one-shot finding identities', () => {
    const site = marsOutposts.sites[0];
    expect(isPreparedResearchOutpostPlanetData({ ...marsOutposts, sites: [site, site] })).toBe(false);
    expect(isPreparedResearchOutpostPlanetData({ ...marsOutposts, sites: [
      site, { ...site, definition: { ...site.definition, id: 'second-site' },
        project: { ...site.project, siteId: 'second-site' } },
    ] })).toBe(false);
  });

  it('requires explicit outer-world delivery, POC events and non-surface deployment', () => {
    expect(isPreparedResearchOutpostPlanetData({ ...jupiterOutposts, destination: undefined })).toBe(false);
    expect(isPreparedResearchOutpostPlanetData({ ...jupiterOutposts, cultureEvents: undefined })).toBe(false);
    expect(isPreparedResearchOutpostPlanetData({ ...jupiterOutposts,
      destination: { ...jupiterOutposts.destination, requiredComponentIds: [] } })).toBe(false);
    expect(isPreparedResearchOutpostPlanetData({ ...jupiterOutposts,
      sites: [{ ...jupiterOutposts.sites[0], deploymentPlatform: 'surface_outpost' }] })).toBe(false);
    expect(isPreparedResearchOutpostPlanetData({ ...jupiterOutposts,
      cultureEvents: jupiterOutposts.cultureEvents.slice(1) })).toBe(false);
  });
});
