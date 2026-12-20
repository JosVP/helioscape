import { describe, expect, it } from 'vitest';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import sharedJson from '../../../../public/data/colonization/shared.json';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import terraformingJson from '../../../../public/data/terraforming.json';
import researchJson from '../../../../public/data/research-tracks.json';
import cultureJson from '../../../../public/data/culture-events.json';
import marsCultureJson from '../../../../public/data/culture-events/colonization-mars.json';
import venusCultureJson from '../../../../public/data/culture-events/colonization-venus.json';
import type {
  ColonizationPlanetDefinition, ColonizationSettlementSeed, ColonizationSharedData, TerraformingData,
} from '@app/core/models';
import { validateColonizationData } from './colonization.validation';
import { findRegionProjection } from '@app/core/systems/colonization/colonization-projection';
import { ColonizationDataCatalog } from '@app/core/services/data/colonization-data.catalog';

const terraforming = terraformingJson as unknown as TerraformingData;
const planets = [marsJson, venusJson] as unknown as ColonizationPlanetDefinition[];
const shared = sharedJson as unknown as ColonizationSharedData;

describe('colonization data validation', () => {
  it('accepts authored colonization projection data', () => {
    const researchIds = new Set(researchJson.map((node) => node.id));
    const eventIds = new Set([...cultureJson, ...marsCultureJson, ...venusCultureJson]
      .map((event) => event.id));
    expect(() => validateColonizationData(shared, planets, terraforming, researchIds,
      eventIds)).not.toThrow();
  });

  it('resolves every authored history template and culture-event ID exactly once', () => {
    const events = [...cultureJson, ...marsCultureJson, ...venusCultureJson];
    expect(new Set(events.map((event) => event.id)).size).toBe(events.length);
    const ids = new Set(events.map((event) => event.id));
    const templates = planets.flatMap((planet) => planet.identity.historyTemplates);
    expect(new Set(templates.map((template) => template.id)).size).toBe(templates.length);
    for (const planet of planets) {
      const kinds = planet.identity.historyTemplates.map((template) => template.kind);
      expect(new Set(kinds).size).toBe(kinds.length);
      for (const template of planet.identity.historyTemplates) {
        if (template.cultureEventId) expect(ids.has(template.cultureEventId)).toBe(true);
      }
    }
  });

  it('ships 50 distinct, phase-complete provisional Mars regions', () => {
    expect(marsJson.regions).toHaveLength(50);
    expect(new Set(marsJson.regions.map((region) => region.id)).size).toBe(50);
    expect(marsJson.regions.map((region) => region.id)).toEqual(expect.arrayContaining([
      'mars_elysium', 'mars_arcadia', 'mars_borealis', 'mars_utopia', 'mars_tharsis',
      'mars_olympus', 'mars_valles', 'mars_hellas', 'mars_argyre',
    ]));
    const requiredPhases = terraforming.planets.mars?.phases.map((phase) => phase.id) ?? [];
    for (const region of marsJson.regions) {
      expect(region.projections.filter((projection) =>
        !('requiredChoiceIds' in projection)).map((projection) => projection.phaseId))
        .toEqual(requiredPhases);
      expect(region.surfaceVisual.characterOverlays.length).toBeGreaterThan(0);
    }
    expect(marsJson.regions.every((region) =>
      !Object.hasOwn(region, 'strategicLeapAllowed'))).toBe(true);
  });

  it('reserves real ecosystems and coast or submergence for supporting phases', () => {
    const ecosystemFlags = new Set([
      'aquatic-ecosystem', 'forested', 'grassland', 'protected-ecosystem', 'wetland',
    ]);
    for (const region of marsJson.regions) {
      for (const projection of region.projections) {
        const isBio = projection.phaseId === 'mars_phase_bio';
        if (!isBio) expect(projection.flags.some((flag) => ecosystemFlags.has(flag))).toBe(false);
        if (projection.surfaceState === 'coastal' || projection.surfaceState === 'submerged') {
          expect(['mars_phase_4_water', 'mars_phase_bio']).toContain(projection.phaseId);
        }
      }
      if (region.surfaceVisual.conservationState === 'protected_edge') {
        const bio = region.projections.find((projection) => projection.phaseId === 'mars_phase_bio');
        expect(bio?.flags).toContain('protected-ecosystem');
      }
    }
  });

  it('keeps authored marker anchors separated on the globe', () => {
    let minimumSeparation = Number.POSITIVE_INFINITY;
    for (const [index, region] of marsJson.regions.entries()) {
      for (const other of marsJson.regions.slice(index + 1)) {
        const latitudeA = region.center.latitude * Math.PI / 180;
        const latitudeB = other.center.latitude * Math.PI / 180;
        const longitudeDelta = (region.center.longitude - other.center.longitude) * Math.PI / 180;
        const cosine = Math.sin(latitudeA) * Math.sin(latitudeB) +
          Math.cos(latitudeA) * Math.cos(latitudeB) * Math.cos(longitudeDelta);
        minimumSeparation = Math.min(minimumSeparation,
          Math.acos(Math.max(-1, Math.min(1, cosine))) * 180 / Math.PI);
      }
    }
    // 12 degrees keeps same-side marker cores distinct at the focused Mars camera scale.
    expect(minimumSeparation).toBeGreaterThan(12);
  });

  it('rejects duplicate IDs and invalid settlement region references', () => {
    const mars = structuredClone(marsJson);
    mars.regions[1].id = mars.regions[0].id;
    (mars.startingSettlements as unknown as ColonizationSettlementSeed[]).push({
      id: 'seed', name: 'Seed', kind: 'ordinary', regionId: 'missing', environment: 'surface',
      primaryFocus: 'agriculture', secondaryFocus: null, population: 1,
    });
    expect(() => validateColonizationData(shared,
      [mars, venusJson] as unknown as ColonizationPlanetDefinition[], terraforming))
      .toThrow(/duplicate region id|unknown region/);
  });

  it('rejects invalid neighbor references and asymmetric adjacency', () => {
    const mars = structuredClone(marsJson);
    mars.regions[0].neighborRegionIds = ['missing'];
    expect(() => validateColonizationData(shared,
      [mars, venusJson] as unknown as ColonizationPlanetDefinition[], terraforming))
      .toThrow(/unknown neighbor/);

    mars.regions[0].neighborRegionIds = [];
    expect(() => validateColonizationData(shared,
      [mars, venusJson] as unknown as ColonizationPlanetDefinition[], terraforming))
      .toThrow(/not symmetric/);
  });

  it('rejects a symmetric but disconnected adjacency graph', () => {
    const mars = structuredClone(marsJson);
    const olympus = mars.regions.find((region) => region.id === 'mars_olympus');
    expect(olympus).toBeDefined();
    if (!olympus) return;
    for (const neighborId of olympus.neighborRegionIds) {
      const neighbor = mars.regions.find((region) => region.id === neighborId);
      if (neighbor) neighbor.neighborRegionIds = neighbor.neighborRegionIds
        .filter((id) => id !== olympus.id);
    }
    olympus.neighborRegionIds = [];
    expect(() => validateColonizationData(shared,
      [mars, venusJson] as unknown as ColonizationPlanetDefinition[], terraforming))
      .toThrow(/adjacency graph is disconnected/);
  });

  it('rejects unknown projection phases and out-of-range stars', () => {
    const mars = structuredClone(marsJson);
    mars.regions[0].projections[0].phaseId = 'missing_phase';
    mars.regions[0].projections[0].habitabilityStars = 6;
    expect(() => validateColonizationData(shared,
      [mars, venusJson] as unknown as ColonizationPlanetDefinition[], terraforming))
      .toThrow(/unknown projection phase|invalid habitability stars/);
  });

  it('rejects missing required projections and empty visual variants', () => {
    const mars = structuredClone(marsJson);
    mars.regions[0].projections.pop();
    mars.regions[1].surfaceVisual.characterOverlays = [];
    expect(() => validateColonizationData(shared,
      [mars, venusJson] as unknown as ColonizationPlanetDefinition[], terraforming))
      .toThrow(/missing projection|invalid surface visual character/);
  });

  it('rejects invalid projection path variants and phase order', () => {
    const mars = structuredClone(marsJson);
    const projection = mars.regions[0].projections[0] as
      typeof mars.regions[0]['projections'][number] & { pathVariant?: string };
    projection.pathVariant = 'wild_venus';
    const first = mars.regions[1].projections[0];
    mars.regions[1].projections[0] = mars.regions[1].projections[1];
    mars.regions[1].projections[1] = first;
    expect(() => validateColonizationData(shared,
      [mars, venusJson] as unknown as ColonizationPlanetDefinition[], terraforming))
      .toThrow(/wrong path variant|out of order/);
  });
  it('rejects inconsistent coastline and submergence flags', () => {
    const mars = structuredClone(marsJson);
    mars.regions[1].projections[2].flags = [];
    expect(() => validateColonizationData(shared,
      [mars, venusJson] as unknown as ColonizationPlanetDefinition[], terraforming))
      .toThrow(/requires flag/);
  });
  it('rejects invalid stage thresholds and Mercury resource costs', () => {
    const tuning = structuredClone(sharedJson);
    tuning.developmentStages[1].minimumPopulation = 0;
    const costs = tuning.investmentPresets[0].mercuryCost as Record<string, number>;
    costs['unobtainium'] = 1;
    expect(() => validateColonizationData(tuning as unknown as ColonizationSharedData,
      planets, terraforming)).toThrow(/population threshold|Mercury resource keys/);
  });
  it('rejects unlock policies that reference unknown authored IDs', () => {
    const mars = structuredClone(marsJson);
    mars.unlockPolicies[0].requirements[0] = { type: 'choice_active', choiceId: 'missing_choice' };
    expect(() => validateColonizationData(shared,
      [mars, venusJson] as unknown as ColonizationPlanetDefinition[], terraforming))
      .toThrow(/unknown choice/);
  });
  it('freezes projection lookup data without touching runtime state', () => {
    const catalog = new ColonizationDataCatalog();
    catalog.load(shared, planets, terraforming, new Set([...cultureJson, ...marsCultureJson, ...venusCultureJson]
      .map(event => event.id)),
      new Set(planets.map(planet => planet.planetId)));
    const runtimeState = { currentPhaseId: 'mars_phase_1_warming' };
    const projections = catalog.getRegion('mars', 'mars_arcadia')?.projections ?? [];
    const projection = findRegionProjection(projections, runtimeState.currentPhaseId);
    expect(Object.isFrozen(projection)).toBe(true);
    expect(() => Object.assign(projection ?? {}, { habitabilityStars: 0 })).toThrow();
    expect(runtimeState.currentPhaseId).toBe('mars_phase_1_warming');
  });
});
