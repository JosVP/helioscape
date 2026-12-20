import { describe, expect, it } from 'vitest';
import { preparedColonizationContracts } from '@app/core/testing/colonization-test-data';
import type { PreparedAtmosphericSiteDefinition } from '../../models/colonization-prepared-atmospheric-site.model';
import { getAtmosphericSiteEligibility } from './colonization-atmospheric-reach';

const sites = preparedColonizationContracts.cloudSites;

describe('Venus atmospheric site reach', () => {
  it('allows any first site and only sites within two authored steps thereafter', () => {
    const graph = fourSiteChain();
    expect(getAtmosphericSiteEligibility(graph, [], [], 'south'))
      .toEqual({ eligible: true, hops: null });
    expect(getAtmosphericSiteEligibility(graph, [resident('north')], [], 'south'))
      .toEqual({ eligible: true, hops: 2 });
    expect(getAtmosphericSiteEligibility(graph, [resident('north')], [], 'far'))
      .toEqual({ eligible: false, reason: 'unreachable' });
  });

  it('reserves one pending first root without using pending projects as anchors', () => {
    const graph = fourSiteChain();
    expect(getAtmosphericSiteEligibility(graph, [], [reservation('north')], 'equator'))
      .toEqual({ eligible: false, reason: 'pending_network_root' });
    expect(getAtmosphericSiteEligibility(graph, [resident('north')], [reservation('south')], 'south'))
      .toEqual({ eligible: false, reason: 'reserved' });
    expect(getAtmosphericSiteEligibility(graph, [resident('north')], [reservation('equator')], 'far'))
      .toEqual({ eligible: false, reason: 'unreachable' });
  });

  it('blocks occupied sites and accepts a completed cloud resident as the only anchor type', () => {
    const graph = fourSiteChain();
    expect(getAtmosphericSiteEligibility(graph, [resident('north')], [], 'north'))
      .toEqual({ eligible: false, reason: 'occupied' });
    expect(getAtmosphericSiteEligibility(graph, [resident('north')], [], 'south'))
      .toEqual({ eligible: true, hops: 2 });
  });
});

function resident(siteId: string): { readonly id: string; readonly siteId: string } {
  return { id: `resident-${siteId}`, siteId };
}

function reservation(siteId: string): { readonly id: string; readonly siteId: string } {
  return { id: `project-${siteId}`, siteId };
}

function fourSiteChain(): readonly PreparedAtmosphericSiteDefinition[] {
  const [north, equator, south] = sites;
  if (!north || !equator || !south) throw new Error('Missing prepared cloud-site fixture.');
  const first: PreparedAtmosphericSiteDefinition = { ...north,
    definition: { ...north.definition, id: 'north' }, neighborSiteIds: ['equator'] };
  const middle: PreparedAtmosphericSiteDefinition = { ...equator,
    definition: { ...equator.definition, id: 'equator' }, neighborSiteIds: ['north', 'south'] };
  const third: PreparedAtmosphericSiteDefinition = { ...south,
    definition: { ...south.definition, id: 'south' }, neighborSiteIds: ['equator', 'far'] };
  const far: PreparedAtmosphericSiteDefinition = { ...south,
    definition: { ...south.definition, id: 'far' }, neighborSiteIds: ['south'] };
  return [first, middle, third, far];
}
