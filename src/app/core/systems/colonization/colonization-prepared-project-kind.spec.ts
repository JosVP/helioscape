import { describe, expect, it } from 'vitest';
import { isPreparedProjectReference, isPreparedProjectReferenceRoster } from '../../models/colonization-prepared-project-reference.validation';
import { freezeColonizationContracts } from '../../services/data/colonization-contract-freeze';
import { resolvePreparedProjectKind } from './colonization-prepared-project-kind';
import { syntheticCloudReference, syntheticCommission, syntheticExpansion } from './colonization-prepared-terminator-test-fixtures';

describe('prepared complete-roster project lookup', () => {
  it('resolves all three kinds, including durable retired references', () => {
    const references = [syntheticCloudReference(),
      { kind: 'terminator_commission', phase: 'retired', claim: syntheticCommission() },
      { kind: 'terminator_expansion', phase: 'pending', claim: syntheticExpansion() }];
    for (const [projectId, kind] of [['test-cloud-project', 'cloud_construction'],
      ['test-commission', 'terminator_commission'], ['test-expansion', 'terminator_expansion']]) {
      expect(resolvePreparedProjectKind({ projectId, references })).toMatchObject({ status: 'resolved', kind });
    }
    expect(resolvePreparedProjectKind({ projectId: 'test-commission', references })).toMatchObject({
      reference: { phase: 'retired' } });
  });

  it('never treats an exact unknown ID as cloud construction', () => {
    for (const projectId of ['unknown', 'test-cloud-project ', 'TEST-CLOUD-PROJECT']) {
      expect(resolvePreparedProjectKind({ projectId, references: [syntheticCloudReference()] })).toEqual({ status: 'unknown' });
    }
    expect(resolvePreparedProjectKind({ projectId: 'unknown', references: [] })).toEqual({ status: 'unknown' });
  });

  it('rejects cross-kind, same-kind and pending/retired ID collisions even for unknown lookup', () => {
    const commission = { kind: 'terminator_commission', phase: 'pending', claim: syntheticCommission() };
    for (const duplicate of [commission, { ...commission, phase: 'retired' },
      { kind: 'terminator_expansion', phase: 'pending', claim: syntheticExpansion('test-commission') }]) {
      const references = [commission, duplicate];
      expect(isPreparedProjectReferenceRoster(references)).toBe(false);
      expect(resolvePreparedProjectKind({ projectId: 'unknown', references })).toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
  });

  it('rejects malformed unrelated references and sparse or decorated rosters', () => {
    const cloud = syntheticCloudReference();
    const malformed = [{ kind: 'other', phase: 'pending', target: cloud },
      { kind: 'terminator_commission', phase: 'pending', claim: syntheticExpansion() },
      { ...cloud, phase: 'complete' }, { ...cloud, population: 0 }];
    for (const reference of malformed) {
      expect(isPreparedProjectReference(reference)).toBe(false);
      expect(resolvePreparedProjectKind({ projectId: 'test-cloud-project', references: [cloud, reference] }))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
    expect(isPreparedProjectReferenceRoster(new Array(1))).toBe(false);
    expect(isPreparedProjectReferenceRoster(Object.assign([cloud], { extra: true }))).toBe(false);
    expect(resolvePreparedProjectKind({ projectId: 'unknown' })).toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('requires complete Venus cloud metadata, not a loose projectId', () => {
    const cloud = syntheticCloudReference();
    if (cloud.kind !== 'cloud_construction') throw new Error('fixture');
    for (const patch of [{ planetId: 'mars' }, { siteId: '' }, { primaryFocus: 'mining' },
      { investmentPresetId: undefined }, { regionId: 'ordinary' }]) {
      expect(isPreparedProjectReference({ ...cloud, target: { ...cloud.target, ...patch } })).toBe(false);
    }
    expect(isPreparedProjectReference({ kind: 'cloud_construction', phase: 'pending', target: { projectId: 'p' } })).toBe(false);
  });

  it('copies/deep-freezes resolved references without touching input or retired IDs on JSON checkpoints', () => {
    const references = freezeColonizationContracts([
      { kind: 'terminator_commission', phase: 'retired', claim: syntheticCommission() }]);
    const before = JSON.stringify(references);
    const result = resolvePreparedProjectKind({ projectId: 'test-commission', references });
    if (result.status !== 'resolved') throw new Error('expected resolution');
    expect(result.reference).not.toBe(references[0]);
    expect(Object.isFrozen(result.reference)).toBe(true);
    if (result.reference.kind === 'cloud_construction') throw new Error('wrong kind');
    expect(Object.isFrozen(result.reference.claim)).toBe(true);
    expect(resolvePreparedProjectKind({ projectId: 'test-commission', references: JSON.parse(before) })).toEqual(result);
    expect(JSON.stringify(references)).toBe(before);
  });
});