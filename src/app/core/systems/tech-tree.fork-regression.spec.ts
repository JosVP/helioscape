import { TestBed } from '@angular/core/testing';
import type { ForkChoice, PendingFork, SerializedGameState, TechNode } from '@app/core/models';
import { globalCultureEventRequest } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TechTreeService } from './tech-tree.service';
import { TerraformingService } from './terraforming.service';

const pending: PendingFork = { planetId: 'mars', techId: 'fork_tech', forkId: 'fork' };

function setup(tag: ForkChoice['tag'] = 'naturalist', effects: ForkChoice['effects'] = []) {
  const choice: ForkChoice = { id: 'choose', label: 'We choose.', tag, effects };
  const node: TechNode = {
    id: 'fork_tech', planet: 'mars', displayName: 'Test fork', description: 'We choose.',
    outcomeSummary: [], prerequisites: [], spilloverPrerequisites: [], rpCost: 0,
    durationYears: 0, effects: [{ type: 'present_fork', forkId: 'fork', choices: [choice] }],
  };
  const child: TechNode = { ...node, id: 'child', prerequisites: ['fork_tech'], effects: [] };
  const nodes = [node, child];
  TestBed.configureTestingModule({ providers: [
    { provide: DataService, useValue: {
      getTechNode: (id: string) => nodes.find((item) => item.id === id),
    } },
    { provide: TerraformingService, useValue: { applyChoice: vi.fn() } },
  ] });
  const state = TestBed.inject(GameStateService);
  const service = TestBed.inject(TechTreeService);
  const bus = TestBed.inject(EventBusService);
  const unlocked = vi.spyOn(bus.techUnlocked$, 'next');
  const requested = vi.spyOn(bus.cultureEventRequested$, 'next');
  state.setPendingFork(pending);
  // Save time is metadata, not a gameplay mutation under test.
  const snapshot = (): SerializedGameState => ({ ...state.serialise(), saveTimestamp: 0 });
  return { state, service, unlocked, requested, node, snapshot };
}

describe('TechTreeService exact pending fork resolution', () => {
  beforeEach(() => TestBed.resetTestingModule());

  const invalidPending: (PendingFork | null)[] = [
    null, { ...pending, planetId: 'venus' }, { ...pending, techId: 'other' },
    { ...pending, forkId: 'stale_fork' },
  ];
  for (const invalid of invalidPending) {
    it(`rejects missing or mismatched pending tuple: ${JSON.stringify(invalid)}`, () => {
      const { state, service, unlocked, requested, snapshot } = setup('naturalist', [
        { type: 'emit_event', eventId: 'ce_choice' },
      ]);
      state.setPendingFork(null);
      state.setPendingFork(invalid);
      expect(state.pendingFork()).toBeNull();
      const before = snapshot();
      service.completeForkChoice('mars', 'fork_tech', 'choose');
      expect(snapshot()).toEqual(before);
      expect(unlocked).not.toHaveBeenCalled();
      expect(requested).not.toHaveBeenCalled();
    });
  }

  it('rejects wrong request planet, unknown tech/choice, and changed fork data', () => {
    const { service, node, unlocked, snapshot } = setup();
    const before = snapshot();
    service.completeForkChoice('venus', 'fork_tech', 'choose');
    service.completeForkChoice('mars', 'unknown', 'choose');
    service.completeForkChoice('mars', 'fork_tech', 'unknown');
    node.effects.splice(0);
    service.completeForkChoice('mars', 'fork_tech', 'choose');
    expect(snapshot()).toEqual(before);
    expect(unlocked).not.toHaveBeenCalled();
  });

  for (const tag of ['naturalist', 'architect'] as const) {
    it(`counts metadata-only ${tag} once`, () => {
      const { state, service } = setup(tag);
      service.completeForkChoice('mars', 'fork_tech', 'choose');
      service.completeForkChoice('mars', 'fork_tech', 'choose');
      expect(state.naturalistCount()).toBe(tag === 'naturalist' ? 1 : 0);
      expect(state.architectCount()).toBe(tag === 'architect' ? 1 : 0);
    });

    it(`counts ${tag} once, preserves authored effects, rejects replay and stale choices`, () => {
      const { state, service, unlocked, requested, snapshot } = setup(tag, [
        { type: 'tag_decision', tag }, { type: 'tag_decision', tag },
        { type: 'set_flag', flag: 'choice_flag' },
        { type: 'apply_colonist_bonus', bonus: 'dense_living' },
        { type: 'emit_event', eventId: 'ce_choice' },
      ]);
      service.completeForkChoice('mars', 'fork_tech', 'choose');
      expect(state.pendingFork()).toBeNull();
      expect(state.completedTechs()).toEqual(['fork_tech']);
      expect(state.naturalistCount()).toBe(tag === 'naturalist' ? 1 : 0);
      expect(state.architectCount()).toBe(tag === 'architect' ? 1 : 0);
      expect(state.serialise().earthFlags['choice_flag']).toBe(true);
      expect(state.serialise().colonistBonuses.denseLiving).toBe(true);
      expect(requested).toHaveBeenCalledExactlyOnceWith({
        ...globalCultureEventRequest('ce_choice'), queuedAtYear: state.gameYear(),
      });
      const after = snapshot();
      service.completeForkChoice('mars', 'fork_tech', 'choose');
      expect(snapshot()).toEqual(after);
      state.setPendingFork({ ...pending, techId: 'different' });
      service.completeForkChoice('mars', 'fork_tech', 'choose');
      expect(state.pendingFork()).toBeNull();
      expect(requested).toHaveBeenCalledOnce();
      expect(unlocked).toHaveBeenCalledExactlyOnceWith({ planetId: 'mars', nodeId: 'fork_tech' });
    });
  }

  it('retains effect-only tags and other authored tag effects', () => {
    const { state, service } = setup('', [{ type: 'tag_decision', tag: 'architect' }]);
    service.completeForkChoice('mars', 'fork_tech', 'choose');
    expect(state.architectCount()).toBe(1);
    state.setPendingFork(pending);
    TestBed.inject(DataService).getTechNode('fork_tech')?.effects.splice(0, 1, {
      type: 'present_fork', forkId: 'fork', choices: [{ id: 'choose', label: 'We choose.',
        tag: 'naturalist', effects: [{ type: 'tag_decision', tag: 'architect' }] }],
    });
    service.completeForkChoice('mars', 'fork_tech', 'choose');
    expect(state.naturalistCount()).toBe(1);
    expect(state.architectCount()).toBe(2);
  });

  it('consumes pending before recursive effects and rejects synchronous reentry', () => {
    const { state, service, requested, unlocked } = setup('naturalist', [
      { type: 'emit_event', eventId: 'ce_choice' }, { type: 'unlock_tech', target: 'child' },
    ]);
    requested.mockImplementation(() => service.completeForkChoice('mars', 'fork_tech', 'choose'));
    service.completeForkChoice('mars', 'fork_tech', 'choose');
    expect(state.completedTechs()).toEqual(['fork_tech', 'child']);
    expect(state.naturalistCount()).toBe(1);
    expect(requested).toHaveBeenCalledOnce();
    expect(unlocked).toHaveBeenCalledTimes(2);
  });

  it('allows a matching timed-research fork whose tech is already marked completed', () => {
    const { state, service } = setup();
    state.unlockTech('fork_tech');
    service.completeForkChoice('mars', 'fork_tech', 'choose');
    expect(state.pendingFork()).toBeNull();
    expect(state.completedTechs()).toEqual(['fork_tech']);
    expect(state.naturalistCount()).toBe(1);
  });
});