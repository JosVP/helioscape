import { describe, expect, it } from 'vitest';
import marsOutposts from '../../../../public/data/ai/colonization/outposts/mars.json';
import type { ResearchOutpostRecord } from '@app/core/models/colonization-site.model';
import type { PreparedResearchOutpostPlanetData } from '@app/core/models/colonization-prepared-outpost.model';
import { isPreparedResearchOutpostPlanetData } from '@app/core/models/colonization-prepared-outpost.validation';
import { getResearchOutpostMarkerViews } from './orrery-research-outpost-markers';

if (!isPreparedResearchOutpostPlanetData(marsOutposts)) {
  throw new Error('Invalid Mars outpost marker fixture');
}
const catalog = marsOutposts as PreparedResearchOutpostPlanetData;
const site = catalog.sites[0];
if (!site) throw new Error('Missing Mars outpost marker site');
const outpost: ResearchOutpostRecord = {
  kind: 'outpost', id: 'arcadia-outpost', name: site.displayName, planetId: 'mars',
  population: 100, progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
  siteId: site.definition.id, establishedYear: 2100,
  findings: site.findings.map(finding => ({
    id: finding.id, cultureEventId: finding.cultureEventId,
    dueYear: 2100 + finding.yearsAfterCommissioning, completedYear: null,
  })),
};

describe('research outpost globe markers', () => {
  it('uses the authored site position and produces a tierless selected point-of-interest', () => {
    let projectedSiteId: string | null = null;
    const markers = getResearchOutpostMarkerViews('mars', [outpost], [catalog], outpost.id, authored => {
      projectedSiteId = authored.definition.id;
      return { xPercent: 43, yPercent: 52, visible: true };
    });
    expect(projectedSiteId).toBe(site.definition.id);
    expect(markers).toHaveLength(1);
    expect(markers[0]).toMatchObject({
      kind: 'research-outpost',
      settlementId: outpost.id,
      selected: true,
      stage: null,
      roleIcons: [],
      xPercent: 43,
      yPercent: 52,
      sourcePurpose: catalog.purpose,
      sourceNotice: catalog.notice,
    });
    expect(markers[0]?.ariaLabel).toContain('Source purpose poc');
    expect(markers[0]?.ariaLabel).toContain(catalog.notice);
    expect(markers[0]?.ariaLabel).toContain('ongoing research');
  });

  it('omits hidden points and rejects records without authored locations', () => {
    expect(getResearchOutpostMarkerViews('mars', [outpost], [catalog], null,
      () => ({ xPercent: 50, yPercent: 50, visible: false }))).toEqual([]);
    expect(() => getResearchOutpostMarkerViews('mars', [outpost], [], null,
      () => ({ xPercent: 0, yPercent: 0, visible: true }))).toThrow(/Missing authored location/);
  });
});
