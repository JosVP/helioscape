import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TechEffect } from '@app/core/models';
import {
  createKardashevTestContext, makeKardashevMilestone,
} from './kardashev.service.spec-helpers';

describe('KardashevService level and milestones', () => {
  beforeEach(() => vi.restoreAllMocks());
  afterEach(() => TestBed.resetTestingModule());

  it.each([[0, 0.73], [100, 2]])('sets level from %i%% coverage',
    (coverage, expected) => {
      const context = createKardashevTestContext({ dysonCoveragePercent: coverage });
      context.service['_processYear']();
      expect(context.gameState.setKardashevLevel).toHaveBeenCalledWith(expected);
    });

  it('sets the midpoint level at 50% coverage', () => {
    const context = createKardashevTestContext({ dysonCoveragePercent: 50 });
    context.service['_processYear']();
    const [level] = context.gameState.setKardashevLevel.mock.calls[0];
    expect(level).toBeCloseTo(1.365, 3);
  });

  it('skips an already completed milestone', () => {
    const milestone = makeKardashevMilestone({ conditions: ['dyson_15_percent'] });
    const context = createKardashevTestContext({ dysonCoveragePercent: 50,
      completedMilestones: ['type_1'] }, [milestone]);
    context.service['_processYear']();
    expect(context.gameState.completeMilestone).not.toHaveBeenCalled();
  });

  it('completes a milestone only when every condition passes', () => {
    const milestone = makeKardashevMilestone({
      conditions: ['dyson_15_percent', 'deuterium_fusion_online'],
    });
    const blocked = createKardashevTestContext({ dysonCoveragePercent: 50 }, [milestone]);
    blocked.service['_processYear']();
    expect(blocked.gameState.completeMilestone).not.toHaveBeenCalled();
    TestBed.resetTestingModule();
    const ready = createKardashevTestContext({ dysonCoveragePercent: 50,
      completedTechs: ['earth_fusion_ignition_theory'] }, [milestone]);
    ready.service['_processYear']();
    expect(ready.gameState.completeMilestone).toHaveBeenCalledWith('type_1');
  });

  it('completes all newly satisfied milestones in one year', () => {
    const first = makeKardashevMilestone({ id: 'first', conditions: ['dyson_10_percent'] });
    const second = makeKardashevMilestone({ id: 'second', conditions: ['dyson_20_percent'] });
    const context = createKardashevTestContext({ dysonCoveragePercent: 50 }, [first, second]);
    context.service['_processYear']();
    expect(context.gameState.completeMilestone).toHaveBeenCalledWith('first');
    expect(context.gameState.completeMilestone).toHaveBeenCalledWith('second');
  });

  it('completes, applies effects, then emits the milestone id', () => {
    const context = createKardashevTestContext({ dysonCoveragePercent: 50 });
    const order: string[] = [];
    context.gameState.completeMilestone.mockImplementation((id: string) => order.push(`complete:${id}`));
    context.techTree.applyEffects.mockImplementation(() => order.push('applyEffects'));
    const received: string[] = [];
    context.eventBus.milestoneReached$.subscribe((id) => received.push(id));
    context.service['_completeMilestone'](makeKardashevMilestone());
    expect(order).toEqual(['complete:type_1', 'applyEffects']);
    expect(received).toEqual(['type_1']);
  });

  it('passes authored milestone effects to the tech tree', () => {
    const context = createKardashevTestContext();
    const effects: TechEffect[] = [{ type: 'emit_event', eventId: 'ce_test' }];
    context.service['_completeMilestone'](makeKardashevMilestone({ effects }));
    expect(context.techTree.applyEffects).toHaveBeenCalledWith(effects, '');
  });
});
