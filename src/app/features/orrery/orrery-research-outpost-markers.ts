import type { ResearchOutpostPlanetId } from '@app/core/models';
import type { PreparedResearchOutpostPlanetData, PreparedResearchOutpostSite } from '@app/core/models/colonization-prepared-outpost.model';
import type { ResearchOutpostRecord } from '@app/core/models/colonization-site.model';
import type { ColonizationMarkerView } from './orrery-colonization-marker.model';

export interface ResearchOutpostMarkerProjection {
  readonly xPercent: number;
  readonly yPercent: number;
  readonly visible: boolean;
}

export function getResearchOutpostMarkerViews(
  planetId: ResearchOutpostPlanetId,
  outposts: readonly ResearchOutpostRecord[],
  catalogs: readonly PreparedResearchOutpostPlanetData[],
  selectedOutpostId: string | null,
  project: (site: PreparedResearchOutpostSite) => ResearchOutpostMarkerProjection,
): readonly ColonizationMarkerView[] {
  const catalog = catalogs.find(item => item.planetId === planetId);
  const sites = new Map(catalog?.sites.map(site => [site.definition.id, site] as const) ?? []);
  return outposts.flatMap(outpost => {
    const site = sites.get(outpost.siteId);
    if (!catalog || catalog.purpose !== 'poc' || !site || site.definition.planetId !== planetId) {
      throw new Error(`Missing authored location for research outpost "${outpost.id}"`);
    }
    const position = project(site);
    if (!position.visible) return [];
    return [{
      regionId: null,
      settlementId: outpost.id,
      planetId,
      label: outpost.name,
      ariaLabel: `${outpost.name}, research outpost, ${outpost.population} residents, ongoing research, ` +
        `${site.deploymentPlatform?.replaceAll('_', ' ') ?? 'field site'}. ` +
        `Source purpose ${catalog.purpose}. ${catalog.notice} Select outpost.`,
      kind: 'research-outpost' as const,
      xPercent: position.xPercent,
      yPercent: position.yPercent,
      selected: selectedOutpostId === outpost.id,
      populationScale: 0.85,
      roleIcons: [],
      stage: null,
      projectionOverlay: null,
      sourcePurpose: catalog.purpose,
      sourceNotice: catalog.notice,
    }];
  });
}
