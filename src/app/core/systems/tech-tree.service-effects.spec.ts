import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { CultureEventRequest, TechEffect } from '@app/core/models';
import { globalCultureEventRequest } from '@app/core/models';
import { makeTechNode, setup } from './tech-tree.service.spec-helpers';

describe('TechTreeService unlocks and effects', () => {
  beforeEach(() => TestBed.resetTestingModule());
  it('does nothing when canUnlock returns false', () => {
    const { service, gameState } = setup();
    service.unlockTech('mars', 'unknown');
    expect(gameState.unlockTech).not.toHaveBeenCalled();
  });
  it('unlocks tech and emits on happy path', () => {
    const { service, gameState, eventBus } = setup([makeTechNode({ id: 'n1' })]);
    const emissions: { planetId: string; nodeId: string }[] = [];
    eventBus.techUnlocked$.subscribe((event) => emissions.push(event));
    service.unlockTech('mars', 'n1');
    expect(gameState.unlockTech).toHaveBeenCalledWith('n1');
    expect(emissions).toEqual([{ planetId: 'mars', nodeId: 'n1' }]);
  });
  it('presents fork without completing tech', () => {
    const { service, gameState, eventBus } = setup([makeTechNode({ id: 'fork_node',
      effects: [{ type: 'present_fork', forkId: 'fork_1', choices: [] }] })]);
    const emissions: { planetId: string; techId: string }[] = [];
    eventBus.forkPresented$.subscribe((event) => emissions.push(event));
    service.unlockTech('mars', 'fork_node');
    expect(gameState.setPendingFork).toHaveBeenCalledWith({ techId: 'fork_node', planetId: 'mars', forkId: 'fork_1' });
    expect(emissions).toEqual([{ planetId: 'mars', techId: 'fork_node' }]);
    expect(gameState.unlockTech).not.toHaveBeenCalled();
  });
  it('processes unlock_tech recursively', () => {
    const { service, gameState } = setup([makeTechNode({ id: 'child' }),
      makeTechNode({ id: 'parent', effects: [{ type: 'unlock_tech', target: 'child' }] })]);
    service.unlockTech('mars', 'parent');
    expect(gameState.unlockTech).toHaveBeenCalledWith('parent');
    expect(gameState.unlockTech).toHaveBeenCalledWith('child');
  });
  function singleEffect(effect: TechEffect) {
    return setup([makeTechNode({ id: 'n1', effects: [effect] })]);
  }
  it('emit_event requests culture event through EventBus', () => {
    const { service, eventBus, gameState } = singleEffect({ type: 'emit_event', eventId: 'ce_test' });
    const requests: CultureEventRequest[] = [];
    eventBus.cultureEventRequested$.subscribe((event) => requests.push(event));
    service.unlockTech('mars', 'n1');
    expect(requests).toEqual([{ ...globalCultureEventRequest('ce_test'), queuedAtYear: 2033 }]);
    expect(gameState.addToEventQueue).toHaveBeenCalledWith(expect.objectContaining({
      eventId: 'ce_test', queuedAtYear: 2033,
    }));
  });
  it('persists an emit_event at its completion year with no event subscriber', () => {
    const { service, gameState } = singleEffect({ type: 'emit_event', eventId: 'ce_test' });
    service.completeNodeResearch('mars', 'n1', 2010);
    expect(gameState.addToEventQueue).toHaveBeenCalledExactlyOnceWith({
      ...globalCultureEventRequest('ce_test'), queuedAtYear: 2010, wasInterrupted: false,
    });
  });
  it('apply_terraforming_choice delegates to TerraformingService', () => {
    const { service, terraformingService } = singleEffect({ type: 'apply_terraforming_choice',
      planet: 'mars', choiceId: 'polar_melt', permanent: true });
    service.completeNodeResearch('mars', 'n1', 2010);
    expect(terraformingService.applyChoice).toHaveBeenCalledWith('mars', 'polar_melt', undefined, 2010);
  });
  it.each(['naturalist', 'architect'] as const)('tag_decision applies %s', (tag) => {
    const { service, gameState } = singleEffect({ type: 'tag_decision', tag });
    service.unlockTech('mars', 'n1');
    expect(tag === 'naturalist' ? gameState.incrementNaturalist : gameState.incrementArchitect)
      .toHaveBeenCalledOnce();
  });
  it.each([
    { bonus: 'dense_living' as const, key: 'denseLiving' },
    { bonus: 'open_environment' as const, key: 'openEnvironment' },
  ])('apply_colonist_bonus applies $bonus', ({ bonus, key }) => {
    const { service, gameState } = singleEffect({ type: 'apply_colonist_bonus', bonus });
    service.unlockTech('mars', 'n1');
    expect(gameState.setColonistBonus).toHaveBeenCalledWith(key, true);
  });
  it('set_flag applies true', () => {
    const { service, gameState } = singleEffect({ type: 'set_flag', flag: 'earth_restored' });
    service.unlockTech('mars', 'n1');
    expect(gameState.setEarthFlag).toHaveBeenCalledWith('earth_restored', true);
  });
  it('spillover_unlock unlocks on target planet', () => {
    const { service, gameState } = setup([makeTechNode({ id: 'venus_spill', planet: 'venus' }),
      makeTechNode({ id: 'n1', effects: [{ type: 'spillover_unlock', targetPlanet: 'venus', targetTech: 'venus_spill' }] })]);
    service.unlockTech('mars', 'n1');
    expect(gameState.unlockTech).toHaveBeenCalledWith('venus_spill');
  });
});