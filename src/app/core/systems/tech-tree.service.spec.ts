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
    { anyOf: undefined, completed: ['a'], expected: false },
    { anyOf: undefined, completed: ['a', 'b'], expected: true },
    { anyOf: ['b', 'c'], completed: ['a', 'b'], expected: true },
    { anyOf: ['b', 'c'], completed: ['b'], expected: false },
  ])('checks the all-of and any-of groups with $completed', ({ anyOf, completed, expected }) => {
    const { service } = setup([makeTechNode({ id: 'n1', prerequisites: anyOf ? ['a'] : ['a', 'b'],
      anyOfPrerequisites: anyOf })], { completedTechs: completed });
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
  it('checks spillover independently of any-of prerequisites', () => {
    const { service } = setup([makeTechNode({ id: 'n1', anyOfPrerequisites: ['a', 'b'],
      spilloverPrerequisites: ['spill_a', 'spill_b'] })], { completedTechs: ['a', 'spill_a'] });
    expect(service.canUnlock('mars', 'n1')).toBe(false);
  });
  it('getAvailableTechs returns only nodes passing canUnlock for planet', () => {
    const { service } = setup([makeTechNode({ id: 'ready' }),
      makeTechNode({ id: 'blocked', prerequisites: ['missing'] })]);
    expect(service.getAvailableTechs('mars').map((node) => node.id)).toEqual(['ready']);
  });
  it('getCompletedTechs returns only completed nodes for planet', () => {
    const { service } = setup([makeTechNode({ id: 'done' }), makeTechNode({ id: 'pending' })],
      { completedTechs: ['done'] });
    expect(service.getCompletedTechs('mars').map((node) => node.id)).toEqual(['done']);
  });
});
