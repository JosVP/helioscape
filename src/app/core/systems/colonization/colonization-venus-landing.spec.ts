import { describe, expect, it } from 'vitest';
import type { PocVenusLandingSite } from '@app/core/models/colonization-poc-venus-landing.model';
import { makeTerraformingState } from '../terraforming.service.spec-helpers';
import { getVenusLandingEligibility } from './colonization-venus-landing';

const phases = [
  { id: 'venus_phase_1_cooling', order: 1 },
  { id: 'venus_phase_3_wild', order: 3, pathVariant: 'wild_venus' as const },
  { id: 'venus_phase_4_water', order: 4, pathVariant: 'wild_venus' as const },
  { id: 'venus_phase_3_europa', order: 3, pathVariant: 'europa_impact' as const },
  { id: 'venus_phase_bio', order: 5 },
];

function site(environment: 'surface' | 'coastal' | 'underwater',
  variant: 'wild_venus' | 'europa_impact' = 'wild_venus',
  patch: Partial<PocVenusLandingSite['paths'][number]['phases'][number]> = {}): PocVenusLandingSite {
  const phaseIds = variant === 'wild_venus'
    ? ['venus_phase_3_wild', 'venus_phase_4_water', 'venus_phase_bio']
    : ['venus_phase_3_europa', 'venus_phase_bio'];
  return {
    id: 'site', regionId: 'region', environment,
    paths: [{ variant, stabilizationPhaseId: phaseIds[0] ?? '',
      phases: phaseIds.map(phaseId => ({ phaseId, safe: true, environment,
        localWaterPresent: environment !== 'surface', ...patch })) }],
  };
}

function query(environment: 'surface' | 'coastal' | 'underwater' = 'surface',
  access: 'surface' | 'marine' = environment === 'underwater' ? 'marine' : 'surface') {
  const terraforming = { ...makeTerraformingState(), venusOpeningDecision: 'wild' as const,
    completedPhaseIds: ['venus_phase_3_wild'], activeAlwaysAvailableIds: ['venus_aa_daynight_mirrors'] };
  return { sites: [site(environment)], regionId: 'region', environment, access, terraforming,
    europaImpacted: false, completedTechs: [access === 'marine'
      ? 'venus_marine_habitats' : 'venus_cloud_settlement_descent'], phases,
    reservedTerminatorRouteRegionIds: [] };
}

function queryForPath(environment: 'surface' | 'coastal' | 'underwater',
  variant: 'wild_venus' | 'europa_impact') {
  const access = environment === 'underwater' ? 'marine' as const : 'surface' as const;
  const stabilizationPhaseId = variant === 'wild_venus'
    ? 'venus_phase_3_wild' : 'venus_phase_3_europa';
  const input = query(environment, access);
  return {
    ...input,
    sites: [site(environment, variant)],
    terraforming: { ...input.terraforming,
      venusOpeningDecision: variant === 'wild_venus' ? 'wild' as const : 'europa_impact' as const,
      completedPhaseIds: [stabilizationPhaseId],
      activeAlwaysAvailableIds: variant === 'wild_venus' && environment !== 'underwater'
        ? ['venus_aa_daynight_mirrors'] : [],
    },
    europaImpacted: variant === 'europa_impact',
    phases: phases.filter(phase => !phase.pathVariant || phase.pathVariant === variant),
  };
}

describe('Venus landing eligibility', () => {
  it.each([
    { environment: 'surface', variant: 'wild_venus' },
    { environment: 'coastal', variant: 'wild_venus' },
    { environment: 'underwater', variant: 'wild_venus' },
    { environment: 'surface', variant: 'europa_impact' },
    { environment: 'coastal', variant: 'europa_impact' },
    { environment: 'underwater', variant: 'europa_impact' },
  ] as const)('accepts an authored $environment site on $variant', ({ environment, variant }) => {
    expect(getVenusLandingEligibility(queryForPath(environment, variant)))
      .toEqual({ status: 'eligible', siteId: 'site' });
  });

  it('requires a completed stabilization, applicable research and operational mirrors on unspun surface', () => {
    const input = query();
    expect(getVenusLandingEligibility(input)).toEqual({ status: 'eligible', siteId: 'site' });
    expect(getVenusLandingEligibility({ ...input,
      terraforming: { ...input.terraforming, activeAlwaysAvailableIds: [] } })).toMatchObject({
      status: 'blocked', reason: expect.stringContaining('mirrors'),
    });
    expect(getVenusLandingEligibility({ ...input,
      terraforming: { ...input.terraforming, completedPhaseIds: [] } })).toMatchObject({
      status: 'blocked', reason: expect.stringContaining('stabilization'),
    });
  });

  it('requires local water and safe coverage through every remaining phase underwater', () => {
    const input = query('underwater');
    expect(getVenusLandingEligibility(input)).toEqual({ status: 'eligible', siteId: 'site' });
    const noWater = site('underwater', 'wild_venus', { localWaterPresent: false });
    expect(getVenusLandingEligibility({ ...input, sites: [noWater] })).toMatchObject({
      status: 'blocked', reason: expect.stringContaining('safe landing site'),
    });
    const unsafe = site('underwater', 'wild_venus', { safe: false });
    expect(getVenusLandingEligibility({ ...input, sites: [unsafe] })).toMatchObject({
      status: 'blocked', reason: expect.stringContaining('safe landing site'),
    });
  });

  it('reserves the Terminator route region and fails closed when route data is unavailable', () => {
    const input = query('underwater');
    expect(getVenusLandingEligibility({ ...input,
      reservedTerminatorRouteRegionIds: ['region'] })).toMatchObject({
      status: 'blocked', reason: expect.stringContaining('reserved'),
    });
    expect(getVenusLandingEligibility({ ...input,
      reservedTerminatorRouteRegionIds: null })).toMatchObject({
      status: 'blocked', reason: expect.stringContaining('route regions'),
    });
  });

  it('requires surface research and persistent local water for a coastal landing', () => {
    const input = query('coastal', 'surface');
    expect(getVenusLandingEligibility(input)).toEqual({ status: 'eligible', siteId: 'site' });
    expect(getVenusLandingEligibility({ ...input, completedTechs: [] })).toMatchObject({
      status: 'blocked', reason: expect.stringContaining('Cloud Settlement Descent'),
    });
    expect(getVenusLandingEligibility({ ...input,
      sites: [site('coastal', 'wild_venus', { localWaterPresent: false })] })).toMatchObject({
      status: 'blocked', reason: expect.stringContaining('safe landing site'),
    });
  });

  it('accepts a complete safe Europa path only after the actual impact and stabilization', () => {
    const input = query();
    const terraforming = { ...input.terraforming, venusOpeningDecision: 'europa_impact' as const,
      completedPhaseIds: ['venus_phase_3_europa'] };
    const europaPhases = phases.filter(phase => !phase.pathVariant || phase.pathVariant === 'europa_impact');
    const candidate = { ...input, terraforming, europaImpacted: true, sites: [site('surface', 'europa_impact')],
      phases: europaPhases };
    expect(getVenusLandingEligibility(candidate)).toEqual({ status: 'eligible', siteId: 'site' });
    expect(getVenusLandingEligibility({ ...candidate, europaImpacted: false })).toMatchObject({
      status: 'blocked',
    });
    expect(getVenusLandingEligibility({ ...candidate,
      sites: [site('surface', 'europa_impact', { safe: false })] })).toMatchObject({
      status: 'blocked', reason: expect.stringContaining('safe landing site'),
    });
  });
});
