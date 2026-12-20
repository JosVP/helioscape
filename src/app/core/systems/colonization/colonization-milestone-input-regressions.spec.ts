import { describe, expect, it } from 'vitest';
import profiles from '../../../../../public/data/colonization/profiles.json';
import { isCivilizationProfiles } from '../../models/colonization-contract-config.validation';
import { planetQuery } from './colonization-economy-test-fixtures';
import { evaluateColonizationMilestone } from './colonization-milestone';

describe('prepared milestone primitive input boundary', () => {
  it('rejects coercible/hostile spin values without invoking conversion', () => {
    if (!isCivilizationProfiles(profiles)) throw new Error('Invalid authored profile fixture');
    let calls = 0;
    const hostile = { toString: (): string => { calls++; return 'spun'; },
      [Symbol.toPrimitive]: (): never => { calls++; throw new Error('must not invoke'); } };
    for (const venusSpin of [hostile, 1, null, ['spun'], Object.defineProperty({}, 'toString', {
      get: (): never => { calls++; throw new Error('must not invoke'); } })]) {
      expect(evaluateColonizationMilestone({ economy: planetQuery(), isUnlocked: true,
        venusSpin, venusMirrorsOperational: false, terminators: [], achievement: null }, profiles))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
    expect(calls).toBe(0);
  });
});