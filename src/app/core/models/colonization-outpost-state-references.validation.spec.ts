import { describe, expect, it } from 'vitest';
import { preparedColonizationContracts, marsColonization, venusColonization } from '../testing/colonization-test-data';
import { createInitialColonization } from '../services/game-state/colonization-state.reducer';
import type { ResearchOutpostRecord } from './colonization-site.model';
import type { ColonizationReferenceCatalog } from './colonization-state-references.validation';
import { hasValidColonizationStateReferences } from './colonization-state-references.validation';

const catalog: ColonizationReferenceCatalog = {
  planets: [marsColonization, venusColonization] as unknown as ColonizationReferenceCatalog['planets'],
  contracts: preparedColonizationContracts,
};

describe('research outpost save references', () => {
  const site = preparedColonizationContracts.outpostSites?.[0]?.sites[0];
  const outerSite = preparedColonizationContracts.outpostSites
    ?.find(catalog => catalog.planetId === 'jupiter')?.sites[0];
  if (!site) throw new Error('Missing prepared Mars outpost fixture');
  if (!outerSite) throw new Error('Missing prepared Jupiter outpost fixture');

  it('accepts pending and commissioned projects only against their authored site and schedule', () => {
    const initial = createInitialColonization(catalog.planets, 2000);
    const project = {
      kind: 'outpost_construction' as const,
      id: 'arcadia-project',
      outpostId: 'arcadia-outpost',
      siteId: site.definition.id,
      name: site.displayName,
      planetId: 'mars' as const,
      startedYear: 2040,
      requiredComponentId: site.componentId,
      completedComponentIds: [],
      completedYear: null,
    };
    const pending = { ...initial, mars: { ...initial.mars,
      researchOutpostProjects: { [project.id]: project } } };
    expect(hasValidColonizationStateReferences(pending, catalog)).toBe(true);

    const establishedYear = 2046;
    const completedProject = { ...project, completedComponentIds: [site.componentId], completedYear: establishedYear };
    const outpost: ResearchOutpostRecord = {
      kind: 'outpost', id: project.outpostId, name: project.name, planetId: 'mars', population: 100,
      siteId: site.definition.id, establishedYear,
      findings: site.findings.map(finding => ({
        id: finding.id, cultureEventId: finding.cultureEventId,
        dueYear: establishedYear + finding.yearsAfterCommissioning, completedYear: null,
      })),
      progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
    };
    const commissioned = { ...pending, mars: { ...pending.mars,
      researchOutposts: { [outpost.id]: outpost },
      researchOutpostProjects: { [project.id]: completedProject } } };
    expect(hasValidColonizationStateReferences(commissioned, catalog)).toBe(true);
    expect(hasValidColonizationStateReferences({ ...commissioned, mars: { ...commissioned.mars,
      researchOutposts: { [outpost.id]: { ...outpost, findings: [
        { ...outpost.findings[0], cultureEventId: 'unknown-event' }, ...outpost.findings.slice(1),
      ] } } } }, catalog)).toBe(false);
  });

  it('validates outer-world projects, ownership and globally unique outpost identities', () => {
    const initial = createInitialColonization(catalog.planets, 2000);
    const project = {
      kind: 'outpost_construction' as const, id: 'jupiter-project', outpostId: 'jupiter-outpost',
      siteId: outerSite.definition.id, name: outerSite.displayName, planetId: 'jupiter' as const,
      startedYear: 2040, requiredComponentId: outerSite.componentId,
      completedComponentIds: [], completedYear: null,
    };
    const pending = { ...initial, outerWorldResearchOutposts: {
      ...initial.outerWorldResearchOutposts,
      jupiter: { ...initial.outerWorldResearchOutposts.jupiter,
        researchOutpostProjects: { [project.id]: project } },
    } };
    expect(hasValidColonizationStateReferences(pending, catalog)).toBe(true);

    const completedYear = 2057;
    const completedProject = { ...project, completedComponentIds: [outerSite.componentId], completedYear };
    const outpost: ResearchOutpostRecord = {
      kind: 'outpost', id: project.outpostId, name: project.name, planetId: 'jupiter', population: 100,
      siteId: project.siteId, establishedYear: completedYear,
      findings: outerSite.findings.map(finding => ({
        id: finding.id, cultureEventId: finding.cultureEventId,
        dueYear: completedYear + finding.yearsAfterCommissioning, completedYear: null,
      })),
      progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
    };
    const commissioned = { ...pending, outerWorldResearchOutposts: {
      ...pending.outerWorldResearchOutposts,
      jupiter: { ...pending.outerWorldResearchOutposts.jupiter,
        researchOutposts: { [outpost.id]: outpost },
        researchOutpostProjects: { [project.id]: completedProject },
      },
    } };
    expect(hasValidColonizationStateReferences(commissioned, catalog)).toBe(true);
    expect(hasValidColonizationStateReferences({ ...commissioned,
      outerWorldResearchOutposts: { ...commissioned.outerWorldResearchOutposts,
        saturn: { ...commissioned.outerWorldResearchOutposts.saturn,
          researchOutpostProjects: { [project.id]: { ...project,
            planetId: 'saturn' as const, siteId: 'saturn_ring_dynamics_station' } },
        },
      },
    }, catalog)).toBe(false);
  });
});
