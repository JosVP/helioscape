import { describe, expect, it } from 'vitest';
import type { PlanetTerraformingState, TerraformingPhase } from '@app/core/models';
import type { ColonizationPlanetDefinition } from '../../models/colonization.model';
import venusMapJson from '../../../../../public/data/ai/colonization/poc-geography/venus.json';
import { preparedColonizationContracts, venusColonization } from '../../testing/colonization-test-data';
import { makeTerraformingState } from '../terraforming.service.spec-helpers';
import { parsePocGeographyMap } from '../../models/colonization-poc-geography.validation';
import { evaluateTerminatorRouteSafety } from './colonization-terminator-route-safety';

const phases = [
  { id: 'venus_phase_1_cooling', order: 1 },
  { id: 'venus_phase_2_co2_removal', order: 2 },
  { id: 'venus_phase_3_wild', order: 3, pathVariant: 'wild_venus' as const },
  { id: 'venus_phase_4_water', order: 4, pathVariant: 'wild_venus' as const },
  { id: 'venus_phase_bio', order: 5 },
] satisfies readonly Pick<TerraformingPhase, 'id' | 'order' | 'pathVariant'>[];
const venusDefinition = venusColonization as unknown as ColonizationPlanetDefinition;

function query(terraforming: PlanetTerraformingState = {
  ...makeTerraformingState(), planetId: 'venus', currentPhaseId: 'venus_phase_2_co2_removal',
  venusOpeningDecision: 'wild', completedPhaseIds: ['venus_phase_1_cooling'],
}) {
  const geography = parsePocGeographyMap(venusMapJson, venusDefinition);
  return {
    project: preparedColonizationContracts.terminator ?? null,
    visuals: geography.venusVisuals ?? null,
    regionBoundaries: geography.boundaries,
    terraforming,
    europaImpacted: false,
    mirrorsOperational: false,
    phases,
  };
}

describe('provisional Terminator route safety', () => {
  it('accepts only a complete route whose every section is safe through the selected future phases', () => {
    expect(evaluateTerminatorRouteSafety(query())).toEqual({
      status: 'safe', routeRegionIds: ['venus_aphrodite_basin', 'venus_ishtar_highlands'],
    });
    const unsafe = query();
    const project = unsafe.project;
    if (!project?.route) throw new Error('Expected prepared provisional route');
    const segments = project.route.segments.map((segment, index) => index === 0
      ? { ...segment, safePhaseIds: ['venus_phase_2_co2_removal'] } : segment);
    expect(evaluateTerminatorRouteSafety({ ...unsafe,
      project: { ...project, route: { ...project.route, segments } } }))
      .toEqual({ status: 'blocked', reason: 'unsafe_future_phase' });
  });

  it('requires completed cooling, an unspun path and mirrors that are not operational', () => {
    const base = query();
    expect(evaluateTerminatorRouteSafety({ ...base,
      terraforming: { ...base.terraforming, completedPhaseIds: [] } }))
      .toEqual({ status: 'blocked', reason: 'cooling_incomplete' });
    expect(evaluateTerminatorRouteSafety({ ...base,
      terraforming: { ...base.terraforming, venusOpeningDecision: 'europa_impact' },
      europaImpacted: true })).toEqual({ status: 'blocked', reason: 'physical_spin' });
    expect(evaluateTerminatorRouteSafety({ ...base, mirrorsOperational: true }))
      .toEqual({ status: 'blocked', reason: 'mirrors_operational' });
  });

  it('rejects mismatched geometry and unknown route regions and fails closed on missing route data', () => {
    const base = query();
    expect(evaluateTerminatorRouteSafety({ ...base, visuals: {
      ...base.visuals, terminatorRoute: [[-180, 0], [180, 5]],
    } })).toEqual({ status: 'blocked', reason: 'route_geometry' });
    expect(evaluateTerminatorRouteSafety({ ...base,
      regionBoundaries: base.regionBoundaries?.filter(boundary =>
        boundary.regionId === 'venus_aphrodite_basin') ?? [] }))
      .toEqual({ status: 'blocked', reason: 'unknown_route_region' });
    expect(evaluateTerminatorRouteSafety({ ...base, project: null }))
      .toEqual({ status: 'approval_required', reason: 'route_data' });
  });
});
