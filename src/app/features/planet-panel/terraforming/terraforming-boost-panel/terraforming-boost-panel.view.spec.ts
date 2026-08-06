import { describe, expect, it } from 'vitest';
import type { AlwaysAvailableOption } from '@app/core/models';
import { getAlwaysAvailableLockedReason } from './terraforming-boost-panel.view';

const option: AlwaysAvailableOption = {
  id: 'future-action',
  name: 'Future action',
  description: 'Unavailable until its prerequisites are complete.',
  cost: {},
  effect: 'test',
  isRepeatable: false,
  isReversible: false,
  prerequisitePhaseIds: ['phase-two'],
  prerequisiteChoiceIds: ['dyson-redeploy'],
  prerequisiteCrossFlags: ['route-open'],
};

describe('getAlwaysAvailableLockedReason', () => {
  it('marks future always-available actions as not yet applicable', () => {
    expect(getAlwaysAvailableLockedReason(option, [], [], new Set())).not.toBeNull();
  });

  it('makes the action applicable after every authored prerequisite', () => {
    expect(getAlwaysAvailableLockedReason(
      option,
      ['phase-two'],
      ['dyson-redeploy'],
      new Set(['route-open']),
    )).toBeNull();
  });
});
