import { describe, expect, it } from 'vitest';
import { isPreparedResearchOutpostCommissionClaim } from './colonization-prepared-outpost-claim.validation';

const claim = {
  kind: 'research_outpost_commission',
  funding: 'unfunded',
  projectId: 'outpost-project',
  outpostId: 'outpost-residents',
  planetId: 'mars',
  siteId: 'mars-arcadia',
  claimedYear: 2040,
  name: 'Arcadia Archive',
};

describe('research outpost commission claims', () => {
  it('accepts a structurally valid unfunded request', () => {
    expect(isPreparedResearchOutpostCommissionClaim(claim)).toBe(true);
    expect(isPreparedResearchOutpostCommissionClaim({ ...claim, planetId: 'jupiter',
      siteId: 'jupiter_magnetosphere_orbital_relay' })).toBe(true);
  });

  it.each([
    { ...claim, funding: 'funded' },
    { ...claim, projectId: claim.outpostId },
    { ...claim, planetId: 'pluto' },
    { ...claim, claimedYear: 2040.5 },
    { ...claim, name: ' ' },
    { ...claim, extra: true },
  ])('rejects invalid commission claims: %j', invalid => {
    expect(isPreparedResearchOutpostCommissionClaim(invalid)).toBe(false);
  });
});
