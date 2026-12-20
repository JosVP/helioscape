import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SettlerTransportService } from '@app/core/systems/settler-transport.service';
import { SettlerFoundingConfirmationService } from './settler-founding-confirmation.service';

const target = { kind: 'ordinary_founding', planetId: 'mars', projectId: 'project',
  settlementId: 'city', settlementName: 'Our city', regionId: 'mars_elysium',
  environment: 'surface', primaryFocus: 'agriculture', investmentPresetId: 'standard' } as const;
const cost = { commonOre: 17, rareMetals: 3, polarVolatiles: 1 };

describe('ordinary founding confirmation', () => {
  const commit = vi.fn(() => true);
  let confirmation: SettlerFoundingConfirmationService;

  beforeEach(() => {
    TestBed.resetTestingModule();
    commit.mockReset().mockReturnValue(true);
    TestBed.configureTestingModule({ providers: [SettlerFoundingConfirmationService,
      { provide: SettlerTransportService, useValue: { commit } }] });
    confirmation = TestBed.inject(SettlerFoundingConfirmationService);
  });

  it('reserves nothing on open or back and keeps the supplied draft intact', () => {
    confirmation.open('draft', target, 10_000, cost, 'revision:1');
    expect(confirmation.pending()).toMatchObject({ target, settlers: 10_000, cost });
    expect(commit).not.toHaveBeenCalled();
    confirmation.close();
    expect(confirmation.pending()).toBeNull();
    expect(commit).not.toHaveBeenCalled();
  });

  it('commits the confirmed quote exactly once', () => {
    confirmation.open('draft', target, 10_000, cost, 'revision:1');
    expect(confirmation.confirm('draft', target, 10_000, cost, 'revision:1')).toBe('accepted');
    expect(commit).toHaveBeenCalledExactlyOnceWith('draft', target, 10_000, cost);
    expect(confirmation.confirm('draft', target, 10_000, cost, 'revision:1')).toBe('stale');
    expect(commit).toHaveBeenCalledOnce();
  });

  it.each([
    { target: { ...target, regionId: 'other' }, settlers: 10_000, cost, context: 'revision:1' },
    { target: { ...target, primaryFocus: 'city' as const }, settlers: 10_000, cost, context: 'revision:1' },
    { target, settlers: 20_000, cost, context: 'revision:1' },
    { target, settlers: 10_000, cost: { ...cost, commonOre: 18 }, context: 'revision:1' },
    { target, settlers: 10_000, cost, context: 'revision:2' },
    { target: null, settlers: 10_000, cost, context: 'revision:1' },
    { target, settlers: 10_000, cost: null, context: 'revision:1' },
  ])('rejects changed or unavailable draft facts without committing', current => {
    confirmation.open('draft', target, 10_000, cost, 'revision:1');
    expect(confirmation.confirm('draft', current.target, current.settlers,
      current.cost, current.context)).toBe('stale');
    expect(confirmation.pending()).toBeNull();
    expect(commit).not.toHaveBeenCalled();
  });

  it('surfaces a rejected root command without treating it as a reservation', () => {
    commit.mockReturnValue(false);
    confirmation.open('draft', target, 10_000, cost, 'revision:1');
    expect(confirmation.confirm('draft', target, 10_000, cost, 'revision:1')).toBe('rejected');
    expect(confirmation.pending()).toBeNull();
  });
});
