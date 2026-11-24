import { describe, expect, it } from 'vitest';
import { marsColonization } from '../../testing/colonization-test-data';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import terraformingJson from '../../../../../public/data/terraforming.json';
import type { ColonizationPlanetDefinition,
  ColonizationRegionDefinition } from '../../models/colonization.model';
import type { ProjectionLookupInput } from '../../models/colonization-projection.model';
import type { CloudSiteDefinition } from '../../models/colonization-site.model';
import type { TerraformingData } from '../../models/terraforming.model';
import { lookupRegionProjection } from './colonization-projection';
import { resolveCloudSiteCharacteristics, resolveRegionCharacteristics,
  validateRegionMineralConstancy } from './colonization-characteristics';
import { getRegionFoundingEligibility } from './colonization-reach';

const mars = marsColonization as unknown as ColonizationPlanetDefinition;
const venus = venusJson as unknown as ColonizationPlanetDefinition;
const terraforming = terraformingJson as unknown as TerraformingData;

function regionById(definition: ColonizationPlanetDefinition,
  id: string): ColonizationRegionDefinition {
  const region = definition.regions.find((entry) => entry.id === id);
  if (!region) throw new Error(`Missing authored fixture ${id}`);
  return region;
}

function input(region: ColonizationRegionDefinition, phaseId: string,
  activeVariant: ProjectionLookupInput['activeVariant'] = 'default',
  activeChoiceIds: readonly string[] = [], isProjected = false): ProjectionLookupInput {
  const phase = terraforming.planets[region.planetId].phases
    .find((entry) => entry.id === phaseId) ?? null;
  return Object.freeze({ phase, phaseId, activeVariant, activeChoiceIds, isProjected });
}

describe('prepared characteristic snapshot using real source projections', () => {
  it('preserves canonical choice-specific precedence and authored stars', () => {
    const region = regionById(mars, 'mars_elysium');
    const baseline = resolveRegionCharacteristics(region, input(region, 'mars_phase_1_warming'));
    const specific = resolveRegionCharacteristics(region, input(region, 'mars_phase_1_warming',
      'default', ['mars_p1_orbital_lasers']));
    expect(baseline).toMatchObject({ projection: { biome: 'sealed volcanic plain' } });
    expect(specific).toMatchObject({ projection: { biome: 'thermolysis-scarred volcanic plain' } });
    if (specific.status !== 'available') throw new Error('Expected authored projection');
    expect(specific.characteristics).toEqual({ fertilityStars: specific.projection.fertilityStars,
      habitabilityStars: specific.projection.habitabilityStars,
      authoredMineralsStars: specific.projection.mineralsStars,
      effectiveMineralsStars: specific.projection.mineralsStars,
      mineralReason: 'authored', miningForbidden: false });
    expect(specific.characteristics).not.toHaveProperty('tier');
    expect(specific.characteristics).not.toHaveProperty('output');
  });

  it('preserves real Venus active-path selection, never fabricating display-phase IDs', () => {
    const region = regionById(venus, 'venus_ishtar_highlands');
    const wild = resolveRegionCharacteristics(region, input(region, 'venus_phase_3_wild',
      'wild_venus', [], true));
    const europa = resolveRegionCharacteristics(region, input(region, 'venus_phase_3_europa',
      'europa_impact', [], true));
    expect(wild).toMatchObject({ status: 'available', isProjected: true,
      projection: { biome: 'arid highland' } });
    expect(europa).toMatchObject({ status: 'available',
      projection: { biome: 'impact-stabilized highland' } });
    const wrongPath = input(region, 'venus_phase_3_europa', 'wild_venus', [], true);
    expect(resolveRegionCharacteristics(region, wrongPath))
      .toEqual(lookupRegionProjection(region, wrongPath));
    expect(resolveRegionCharacteristics(region, wrongPath))
      .toMatchObject({ reason: 'phase_not_on_active_path' });
  });

  it('reports authored versus underwater-effective minerals without mutating Aphrodite', () => {
    const source = regionById(venus, 'venus_aphrodite_basin');
    const region = Object.freeze({ ...source, projections: Object.freeze(source.projections
      .map((projection) => Object.freeze({ ...projection, flags: Object.freeze([...projection.flags]) }))) });
    const before = JSON.stringify(region);
    const land = resolveRegionCharacteristics(region, input(region, 'venus_phase_1_cooling'));
    const underwater = resolveRegionCharacteristics(region, input(region, 'venus_phase_4_water',
      'wild_venus', [], true));
    expect(land).toMatchObject({ characteristics: { authoredMineralsStars: 3,
      effectiveMineralsStars: 3, mineralReason: 'authored', miningForbidden: false } });
    expect(underwater).toMatchObject({ projection: { mineralsStars: 0, surfaceState: 'submerged' },
      characteristics: { authoredMineralsStars: 0, effectiveMineralsStars: 0,
        mineralReason: 'underwater', miningForbidden: true } });
    expect(JSON.stringify(region)).toBe(before);
  });

  it('keeps Mars land/future-coast/coastal minerals authored across real phases', () => {
    const region = mars.regions[1];
    for (const phaseId of ['mars_phase_1_warming', 'mars_phase_3_magnetic', 'mars_phase_4_water']) {
      const result = resolveRegionCharacteristics(region, input(region, phaseId, 'default', [], true));
      if (result.status !== 'available') throw new Error('Missing Mars phase fixture');
      expect(result.characteristics.effectiveMineralsStars).toBe(result.projection.mineralsStars);
      expect(result.characteristics.mineralReason).toBe('authored');
    }
  });

  it('leaves unavailable reasons/metadata unchanged and missing future projections read-only', () => {
    const source = regionById(mars, 'mars_elysium');
    const region = Object.freeze({ ...source, projections: Object.freeze([]) });
    const cases: readonly ProjectionLookupInput[] = [
      input(region, 'mars_phase_4_water', 'default', [], true),
      { ...input(region, 'missing'), phase: null },
      { ...input(region, 'mars_phase_1_warming'), phaseId: null },
    ];
    for (const query of cases) {
      expect(resolveRegionCharacteristics(region, query)).toEqual(lookupRegionProjection(region, query));
      expect(resolveRegionCharacteristics(region, query)).not.toHaveProperty('characteristics');
    }
    expect(region.projections).toEqual([]);
  });

  it('forecast inspection cannot alter current reach, eligibility or prepared state', () => {
    const region = regionById(venus, 'venus_aphrodite_basin');
    const state = Object.freeze({ residents: Object.freeze([]), reservations: Object.freeze([]) });
    const query = Object.freeze({ graph: { planetId: venus.planetId, regions: venus.regions }, state,
      request: { kind: 'ordinary_descent' as const, planetId: venus.planetId, regionId: region.id },
      environmentEligibility: () => ({ eligible: false as const, reason: 'current_gate_closed' }) });
    const before = JSON.stringify(state);
    const eligibility = getRegionFoundingEligibility(query);
    resolveRegionCharacteristics(region, input(region, 'venus_phase_4_water', 'wild_venus', [], true));
    resolveRegionCharacteristics({ ...region, projections: [] },
      input(region, 'venus_phase_4_water', 'wild_venus', [], true));
    expect(getRegionFoundingEligibility(query)).toEqual(eligibility);
    expect(eligibility).toMatchObject({ eligible: false, reason: 'environment_ineligible' });
    expect(JSON.stringify(state)).toBe(before);
  });

  it('uses authored cloud-site fixed 3/3/0, with no region input or fallback', () => {
    const site: CloudSiteDefinition = Object.freeze({ kind: 'cloud_site', id: 'test_authored_cloud',
      planetId: 'venus', allowedFocuses: Object.freeze(['city'] as const),
      characteristics: Object.freeze({ fertility: 3, habitability: 3, minerals: 0 }) });
    expect(resolveCloudSiteCharacteristics(site)).toEqual({ fertilityStars: 3, habitabilityStars: 3,
      authoredMineralsStars: 0, effectiveMineralsStars: 0,
      mineralReason: 'engineered_cloud_site', miningForbidden: true });
    const invalid = { ...site, characteristics: { ...site.characteristics, minerals: 1 } };
    expect(() => resolveCloudSiteCharacteristics(invalid as CloudSiteDefinition)).toThrow('3/3/0');
  });

  it('validates land mineral constancy across choices/paths, exempting underwater', () => {
    for (const region of [...mars.regions, ...venus.regions]) {
      expect(() => validateRegionMineralConstancy(region)).not.toThrow();
    }
    const region = regionById(venus, 'venus_aphrodite_basin');
    const changedLand = { ...region, projections: region.projections.map((projection, index) =>
      index === 0 ? { ...projection, mineralsStars: projection.mineralsStars + 1 } : projection) };
    expect(() => validateRegionMineralConstancy(changedLand)).toThrow('Changing authored land');
    const changedUnderwater = { ...region, projections: region.projections.map((projection) =>
      projection.surfaceState === 'submerged' ? { ...projection, mineralsStars: 1 } : projection) };
    expect(() => validateRegionMineralConstancy(changedUnderwater)).not.toThrow();
  });
});