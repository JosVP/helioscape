import { describe, expect, it } from 'vitest';
import marsOutposts from '../../../../public/data/ai/colonization/outposts/mars.json';
import type { ResearchOutpostConstructionProject } from './colonization-outpost-construction.model';
import { isPreparedResearchOutpostPlanetData } from './colonization-prepared-outpost.validation';
import { isResearchOutpostConstructionProject } from './colonization-outpost-construction.validation';

if (!isPreparedResearchOutpostPlanetData(marsOutposts)) throw new Error('Invalid outpost catalog fixture');
const site = marsOutposts.sites[0];
const project: ResearchOutpostConstructionProject = {
  kind: 'outpost_construction',
  id: 'arcadia-project',
  outpostId: 'arcadia-outpost',
  siteId: site.definition.id,
  name: site.displayName,
  planetId: 'mars',
  startedYear: 2040,
  requiredComponentId: site.componentId,
  completedComponentIds: [],
  completedYear: null,
};

describe('research outpost construction persistence', () => {
  it('binds a pending one-shot project to its authored site and component', () => {
    expect(isResearchOutpostConstructionProject(project, site)).toBe(true);
    expect(isResearchOutpostConstructionProject({
      ...project, completedComponentIds: [site.componentId], completedYear: 2046,
    }, site)).toBe(true);
  });

  it('rejects duplicate delivery, wrong site, and inconsistent completion facts', () => {
    for (const invalid of [
      { ...project, siteId: 'other-site' },
      { ...project, requiredComponentId: 'other-component' },
      { ...project, completedComponentIds: [site.componentId, site.componentId], completedYear: 2046 },
      { ...project, completedComponentIds: [site.componentId], completedYear: null },
      { ...project, completedYear: 2046 },
      { ...project, startedYear: 2040.5 },
      { ...project, planetId: 'venus' },
    ]) expect(isResearchOutpostConstructionProject(invalid, site)).toBe(false);
  });
});
