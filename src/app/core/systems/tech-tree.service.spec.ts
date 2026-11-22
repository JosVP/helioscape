import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { makeTechNode, setup } from './tech-tree.service.spec-helpers';

describe('TechTreeService availability', () => {
  beforeEach(() => TestBed.resetTestingModule());
  it('returns false when node does not exist', () => {
    expect(setup().service.canUnlock('mars', 'unknown_node')).toBe(false);
  });
  it('returns false when fork is pending', () => {
    const { service } = setup([makeTechNode({ id: 'n1' })], {
      pendingFork: { techId: 'prev_fork', planetId: 'mars', forkId: 'f1' },
    });
    expect(service.canUnlock('mars', 'n1')).toBe(false);
  });
  it('returns false when node already completed', () => {
    const { service } = setup([makeTechNode({ id: 'n1' })], { completedTechs: ['n1'] });
    expect(service.canUnlock('mars', 'n1')).toBe(false);
  });
  it('returns true with no prerequisites', () => {
    expect(setup([makeTechNode({ id: 'n1' })]).service.canUnlock('mars', 'n1')).toBe(true);
  });
  it.each([
    { mode: 'all' as const, completed: ['a'], expected: false },
    { mode: 'all' as const, completed: ['a', 'b'], expected: true },
    { mode: 'any' as const, completed: ['b'], expected: true },
    { mode: 'any' as const, completed: [], expected: false },
    { mode: undefined, completed: ['a'], expected: false },
  ])('checks prerequisite mode $mode with $completed', ({ mode, completed, expected }) => {
    const { service } = setup([makeTechNode({ id: 'n1', prerequisites: ['a', 'b'],
      prerequisiteMode: mode })], { completedTechs: completed });
    expect(service.canUnlock('mars', 'n1')).toBe(expected);
  });
  it.each([
    { completed: ['spill_a'], expected: false },
    { completed: ['spill_a', 'spill_b'], expected: true },
  ])('checks all spillover prerequisites with $completed', ({ completed, expected }) => {
    const { service } = setup([makeTechNode({ id: 'n1', spilloverPrerequisites: ['spill_a', 'spill_b'] })],
      { completedTechs: completed });
    expect(service.canUnlock('mars', 'n1')).toBe(expected);
  });
  it('checks spillover independently of any prerequisite mode', () => {
    const { service } = setup([makeTechNode({ id: 'n1', prerequisites: ['a'], prerequisiteMode: 'any',
      spilloverPrerequisites: ['spill_a', 'spill_b'] })], { completedTechs: ['a', 'spill_a'] });
    expect(service.canUnlock('mars', 'n1')).toBe(false);
  });
  it.each([{ count: 2, expected: false }, { count: 3, expected: true }])(
    'checks naturalist gate at $count', ({ count, expected }) => {
      const { service } = setup([makeTechNode({ id: 'n1',
        spilloverGate: { mode: 'min_naturalist_nodes', count: 3 } })], { naturalistCount: count });
      expect(service.canUnlock('mars', 'n1')).toBe(expected);
    });
  it('getAvailableTechs returns only nodes passing canUnlock for planet', () => {
    const { service } = setup([makeTechNode({ id: 'ready' }),
      makeTechNode({ id: 'blocked', prerequisites: ['missing'], prerequisiteMode: 'all' })]);
    expect(service.getAvailableTechs('mars').map((node) => node.id)).toEqual(['ready']);
  });
  it('getCompletedTechs returns only completed nodes for planet', () => {
    const { service } = setup([makeTechNode({ id: 'done' }), makeTechNode({ id: 'pending' })],
      { completedTechs: ['done'] });
    expect(service.getCompletedTechs('mars').map((node) => node.id)).toEqual(['done']);
  });
});
