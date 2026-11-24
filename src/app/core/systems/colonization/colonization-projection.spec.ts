import { describe, expect, it } from 'vitest';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import terraformingJson from '../../../../../public/data/terraforming.json';
import type {
  ColonizationPlanetDefinition, ColonizationRegionDefinition, PhasePathVariant,
  RegionProjection, TerraformingData,
} from '@app/core/models';
import { buildProjectionTimeline, findRegionProjection,
  lookupRegionProjection } from './colonization-projection';

const terraforming = terraformingJson as unknown as TerraformingData;
const mars = marsJson as unknown as ColonizationPlanetDefinition;
const venus = venusJson as unknown as ColonizationPlanetDefinition;

describe('colonization projection lookup', () => {
  it('resolves current and future authored phases without mutating source data', () => {
    const region = mars.regions[1];
    const before = structuredClone(region);
    const current = lookup(region, 'mars_phase_1_warming', 'default', false);
    const future = lookup(region, 'mars_phase_4_water', 'default', true);
    expect(current.status).toBe('available');
    expect(future.status === 'available' && future.projection.surfaceState).toBe('coastal');
    expect(region).toEqual(before);
  });

  it('returns typed unavailable results for missing phases and projections', () => {
    const missingPhase = lookupRegionProjection(mars.regions[0], { phase: null,
      phaseId: 'missing', activeVariant: 'default', activeChoiceIds: [], isProjected: true });
    const missingRegion: ColonizationRegionDefinition = { ...mars.regions[0], projections: [] };
    const missingProjection = lookup(missingRegion, 'mars_phase_1_warming', 'default', true);
    expect(missingPhase).toMatchObject({ status: 'unavailable', reason: 'phase_unavailable' });
    expect(missingProjection).toMatchObject({ status: 'unavailable',
      reason: 'region_projection_unavailable' });
  });

  it('filters Venus phase schema to the selected path variant', () => {
    const wild = timeline(venus, 'venus_phase_1_cooling', 'wild_venus');
    const europa = timeline(venus, 'venus_phase_1_cooling', 'europa_impact');
    expect(wild.options.map((option) => option.phaseId)).toContain('venus_phase_3_wild');
    expect(wild.options.map((option) => option.phaseId)).not.toContain('venus_phase_3_europa');
    expect(europa.options.map((option) => option.phaseId)).toContain('venus_phase_3_europa');
    expect(europa.options.map((option) => option.phaseId)).not.toContain('venus_phase_4_water');
  });

  it('represents future coast and submerged projection states', () => {
    const coast = lookup(mars.regions[1], 'mars_phase_3_magnetic', 'default', true);
    const submergedProjection: RegionProjection = { ...mars.regions[1].projections[2],
      surfaceState: 'submerged', flags: ['submerged'] };
    const submerged: ColonizationRegionDefinition = { ...mars.regions[1],
      projections: [submergedProjection] };
    const submergedResult = lookup(submerged, 'mars_phase_3_magnetic', 'default', true);
    expect(coast.status === 'available' && coast.projection.surfaceState).toBe('future_coast');
    expect(submergedResult.status === 'available' && submergedResult.projection.surfaceState)
      .toBe('submerged');
  });

  it('prefers a matching choice-specific projection over the phase baseline', () => {
    const elysium = mars.regions.find((region) => region.id === 'mars_elysium');
    if (!elysium) throw new Error('Missing Elysium');
    const baseline = findRegionProjection(elysium.projections, 'mars_phase_1_warming');
    const lasers = findRegionProjection(elysium.projections, 'mars_phase_1_warming',
      'default', ['mars_p1_orbital_lasers']);
    expect(baseline?.biome).toBe('sealed volcanic plain');
    expect(lasers?.biome).toBe('thermolysis-scarred volcanic plain');
  });
});

function lookup(region: ColonizationRegionDefinition, phaseId: string,
  variant: PhasePathVariant, projected: boolean) {
  const phase = [...terraforming.planets[region.planetId].phases,
    ...(terraforming.planets[region.planetId].openingDecision
      ? [terraforming.planets[region.planetId].openingDecision] : [])]
    .find((item) => item?.id === phaseId) ?? null;
  return lookupRegionProjection(region, { phase, phaseId, activeVariant: variant,
    activeChoiceIds: [],
    isProjected: projected });
}

function timeline(definition: ColonizationPlanetDefinition, currentPhaseId: string,
  variant: PhasePathVariant) {
  const source = terraforming.planets[definition.planetId];
  const phases = [...(source.openingDecision ? [source.openingDecision] : []), ...source.phases]
    .filter((phase) => !phase.pathVariant || phase.pathVariant === variant);
  return buildProjectionTimeline(definition, phases, currentPhaseId, variant);
}
