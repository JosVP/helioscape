import { describe, expect, it } from 'vitest';
import { hasQueueableInfrastructureBlocker } from './terraforming-choice-panel.component';

describe('hasQueueableInfrastructureBlocker', () => {
  it('enables the one-click queue action for real infrastructure blockers', () => {
    expect(hasQueueableInfrastructureBlocker([
      'Requires Ice Extraction Complex for ganymede (build and dispatch it from Mercury)',
      'Requires Mass Driver Package for ganymede (build and dispatch it from Mercury)',
    ])).toBe(true);
  });

  it('does not treat resource or assignment blockers as queueable equipment', () => {
    expect(hasQueueableInfrastructureBlocker([
      '6% Dyson coverage required (4% available)',
      'ganymede export is already assigned to venus',
    ])).toBe(false);
  });
});
