import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataService } from '@app/core/services/data.service';
import { mockFetchFor } from '@app/core/services/data-service.spec-fetch';
import researchNodes from '../../../../public/data/research-tracks.json';
import researchLayout from '../../../../public/data/research-layout.json';
import researchArcs from '../../../../public/data/research-arcs.json';
import cultureEvents from '../../../../public/data/culture-events.json';
import milestones from '../../../../public/data/kardashev-milestones.json';
import bioPhases from '../../../../public/data/bio-phases.json';
import terraforming from '../../../../public/data/terraforming.json';
import mercuryBuildings from '../../../../public/data/mercury-buildings.json';
import venusColonization from '../../../../public/data/colonization/venus.json';

describe('culture-event catalog references', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('resolves every authored event reference across loaded catalogs', async () => {
    const data = new DataService();
    mockFetchFor(data, {
      '/data/research-tracks.json': researchNodes,
      '/data/research-layout.json': researchLayout,
      '/data/research-arcs.json': researchArcs,
      '/data/culture-events.json': cultureEvents,
      '/data/kardashev-milestones.json': milestones,
      '/data/bio-phases.json': bioPhases,
      '/data/terraforming.json': terraforming,
    });
    await data.loadAll();

    const events = data.getAllCultureEvents();
    const eventIds = new Set(events.map(event => event.id));
    expect(eventIds.size).toBe(events.length);
    const techIds = [
      ...events.flatMap(event => event.trigger.type === 'tech_completed' ? [event.trigger.techId] : []),
      ...mercuryBuildings.flatMap(building => building.unlockCondition?.startsWith('earth_') ? [building.unlockCondition] : []),
      ...venusColonization.cloudSettlements.transitionCapabilities.flatMap(capability => capability.requiredTechIds),
      ...venusColonization.unlockPolicies.flatMap(policy => policy.requirements.flatMap(requirement =>
        requirement.type === 'tech_completed' && 'techId' in requirement && requirement.techId ? [requirement.techId] : [])),
    ];
    expect(techIds.filter(id => !data.getTechNode(id))).toEqual([]);
    const authoredChoiceEffects = new Map([
      ['ce_moon_refusing_return', ['culture:moon:residents_remain', 'culture:moon:residents_recalled']],
      ['ce_fermi_silence_detected', ['culture:fermi:broadcast', 'culture:fermi:go_quiet',
        'culture:fermi:continue_as_normal']],
    ]);
    for (const [eventId, expectedFlags] of authoredChoiceEffects) {
      const event = data.getCultureEvent(eventId);
      expect(event?.choices.flatMap(choice => choice.effects)).toEqual(
        expectedFlags.map(flag => ({ type: 'set_flag', flag })),
      );
    }

    const references = collectEventReferences([
      data.getAllResearchNodes(),
      data.getAllResearchArcs(),
      data.getAllMilestones(),
      data.getAllTerraformingPlanets(),
      data.getBioPhases('mars'),
      data.getBioPhases('venus'),
      data.getColonizationContractDefinitions().outpostSites,
    ]);
    expect(references.filter(id => !eventIds.has(id))).toEqual([]);
    for (const catalog of data.getColonizationContractDefinitions().outpostSites ?? []) {
      const planet = data.getAllColonizationPlanets().find(item => item.planetId === catalog.planetId);
      const regionIds = planet ? new Set(planet.regions.map(region => region.id)) : null;
      for (const site of catalog.sites) {
        if (regionIds) expect(regionIds.has(site.definition.regionId)).toBe(true);
        else if (catalog.planetId === 'europa' || catalog.planetId === 'enceladus') {
          expect(site.deploymentPlatform).toBe('surface_outpost');
        } else expect(site.deploymentPlatform).toMatch(/^(orbital_station|atmospheric_platform)$/);
        expect(site.project.siteId).toBe(site.definition.id);
        expect(data.getMercuryComponent(site.componentId)).toMatchObject({
          targetEffect: 'research_outpost_component', projectOnly: 'research_outpost',
        });
        for (const finding of site.findings) {
          const event = data.getCultureEvent(finding.cultureEventId);
          expect(event).toBeDefined();
          expect(event?.trigger.type).toBe('scripted');
          expect(event?.choices).toEqual([]);
        }
      }
      if (!planet) {
        expect(catalog.destination).toMatchObject({ id: catalog.planetId, purpose: 'poc' });
        expect(catalog.notice).toContain('POC only');
      }
    }
  });
});

function collectEventReferences(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(collectEventReferences);
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, child]) => {
    const direct = (key === 'eventId' || key === 'completeCeId')
      && typeof child === 'string' && child.startsWith('ce_') ? [child] : [];
    return [...direct, ...collectEventReferences(child)];
  });
}
