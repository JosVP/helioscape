import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { ForkChoice, TechNode } from '@app/core/models';
import { makeTechNode, setup } from './tech-tree.service.spec-helpers';

function makeForkNode(choices: ForkChoice[]): TechNode {
  return makeTechNode({ id: 'fork_tech', effects: [{ type: 'present_fork', forkId: 'f1', choices }] });
}
const pendingFork = { techId: 'fork_tech', planetId: 'mars', forkId: 'f1' };

describe('TechTreeService completeForkChoice', () => {
  beforeEach(() => TestBed.resetTestingModule());
  it('does nothing when tech node does not exist', () => {
    const { service, gameState } = setup([], { pendingFork });
    service.completeForkChoice('mars', 'nonexistent', 'c1');
    expect(gameState.completeFork).not.toHaveBeenCalled();
  });
  it('does nothing when choice ID not found', () => {
    const { service, gameState } = setup([makeForkNode([{ id: 'c1', label: 'A', tag: '', effects: [] }])],
      { pendingFork });
    service.completeForkChoice('mars', 'fork_tech', 'wrong_id');
    expect(gameState.completeFork).not.toHaveBeenCalled();
    expect(gameState.pendingFork()).toEqual(pendingFork);
  });
  it('applies naturalist tag, unlocks fork tech, clears fork, and emits', () => {
    const { service, gameState, eventBus } = setup([makeForkNode([
      { id: 'c1', label: 'Go green', tag: 'naturalist', effects: [] },
    ])], { pendingFork });
    const emissions: { planetId: string; nodeId: string }[] = [];
    eventBus.techUnlocked$.subscribe((event) => emissions.push(event));
    service.completeForkChoice('mars', 'fork_tech', 'c1');
    expect(gameState.incrementNaturalist).toHaveBeenCalledOnce();
    expect(gameState.unlockTech).toHaveBeenCalledWith('fork_tech');
    expect(gameState.completeFork).toHaveBeenCalledWith('fork_tech', 'c1');
    expect(gameState.pendingFork()).toBeNull();
    expect(emissions).toEqual([{ planetId: 'mars', nodeId: 'fork_tech' }]);
  });
  it('applies architect tag', () => {
    const { service, gameState } = setup([makeForkNode([
      { id: 'c2', label: 'Build more', tag: 'architect', effects: [] },
    ])], { pendingFork });
    service.completeForkChoice('mars', 'fork_tech', 'c2');
    expect(gameState.incrementArchitect).toHaveBeenCalledOnce();
    expect(gameState.incrementNaturalist).not.toHaveBeenCalled();
  });
  it('applies choice effects through effect dispatcher', () => {
    const { service, gameState } = setup([makeForkNode([{ id: 'c1', label: 'Flag it', tag: '',
      effects: [{ type: 'set_flag', flag: 'earth_unity_act' }] }])], { pendingFork });
    service.completeForkChoice('mars', 'fork_tech', 'c1');
    expect(gameState.setEarthFlag).toHaveBeenCalledWith('earth_unity_act', true);
  });
});