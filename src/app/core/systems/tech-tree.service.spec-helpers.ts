import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import { Subject } from 'rxjs';
import type { CultureEventRequest, PendingFork, TechNode } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { TechTreeService } from './tech-tree.service';
import { TerraformingService } from './terraforming.service';
import { NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER } from './simulation-test-providers';

export function makeTechNode(overrides: Partial<TechNode> = {}): TechNode {
  return { id: 'test_node', planet: 'mars', displayName: 'Test Node', description: 'We test a node.',
    outcomeSummary: ['Applies test effects.'], prerequisites: [], spilloverPrerequisites: [],
    rpCost: 0, durationYears: 0, effects: [], ...overrides };
}

interface StateOptions {
  completedTechs?: string[];
  pendingFork?: PendingFork | null;
  naturalistCount?: number;
}

export function setup(nodes: TechNode[] = [], opts: StateOptions = {}) {
  const completedTechs = signal(opts.completedTechs ?? []);
  const pendingFork = signal<PendingFork | null>(opts.pendingFork ?? null);
  const naturalistCount = signal(opts.naturalistCount ?? 0);
  const gameState = {
    completedTechs: completedTechs.asReadonly(), pendingFork: pendingFork.asReadonly(),
    naturalistCount: naturalistCount.asReadonly(), gameYear: signal(2033).asReadonly(),
    _setCompletedTechs: (value: string[]) => completedTechs.set(value),
    _setPendingFork: (value: PendingFork | null) => pendingFork.set(value),
    _setNaturalistCount: (value: number) => naturalistCount.set(value),
    unlockTech: vi.fn((id: string) => completedTechs.update((ids) => ids.includes(id) ? ids : [...ids, id])),
    setPendingFork: vi.fn((fork: PendingFork | null) => pendingFork.set(fork)),
    completeFork: vi.fn(() => pendingFork.set(null)),
    addToEventQueue: vi.fn(), applyTerraformingChoice: vi.fn(),
    incrementNaturalist: vi.fn(() => naturalistCount.update((count) => count + 1)),
    incrementArchitect: vi.fn(), setColonistBonus: vi.fn(), setEarthFlag: vi.fn(),
  };
  const data = {
    getTechNode: vi.fn((id: string) => nodes.find((node) => node.id === id)),
    getTechNodesForPlanet: vi.fn((id: string) => nodes.filter((node) => node.planet === id)),
  };
  const eventBus = {
    techUnlocked$: new Subject<{ planetId: string; nodeId: string }>(),
    forkPresented$: new Subject<{ planetId: string; techId: string }>(),
    cultureEventRequested$: new Subject<CultureEventRequest>(),
  };
  const terraformingService = { applyChoice: vi.fn() };
  TestBed.configureTestingModule({ providers: [TechTreeService,
    { provide: GameStateService, useValue: gameState }, { provide: DataService, useValue: data },
    { provide: EventBusService, useValue: eventBus },
    { provide: TerraformingService, useValue: terraformingService },
    NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER,
  ] });
  return { service: TestBed.inject(TechTreeService), gameState, data, eventBus, terraformingService };
}