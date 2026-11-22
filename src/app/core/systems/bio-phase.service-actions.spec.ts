import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import type { BioPhaseEvent } from '@app/core/models';
import type { BioPhaseTestContext } from './bio-phase.service.spec-setup';
import { setupBioPhaseTest } from './bio-phase.service.spec-setup';
import {
  makePhaseDef,
  makePhaseState,
  makePlanetBioState,
} from './bio-phase.service.spec-helpers';

describe('BioPhaseService actions and requests', () => {
  let service: BioPhaseTestContext['service'];
  let gameState: BioPhaseTestContext['gameState'];
  let eventBus: BioPhaseTestContext['eventBus'];

  function setup(...args: Parameters<typeof setupBioPhaseTest>): void {
    ({ service, gameState, eventBus } = setupBioPhaseTest(...args));
  }

  beforeEach(() => TestBed.resetTestingModule());

  describe('applyAction()', () => {
    it('transitions available phase to running on first action and emits bioPhaseStarted$', () => {
      const def = makePhaseDef({ id: 'mars-bio-1', actions: ['seed_cyanobacteria'] });
      const phase = makePhaseState({ status: 'available' });
      const bioPhases = { mars: makePlanetBioState([phase]) };

      const emitted: BioPhaseEvent[] = [];
      setup({ mars: [def] }, { bioPhases, gameYear: 2033 });
      eventBus.bioPhaseStarted$.subscribe((e) => emitted.push(e));

      service.applyAction('mars', 0, 'seed_cyanobacteria');

      expect(gameState.updateBioPhase).toHaveBeenCalledWith('mars', 0, {
        actionsTaken: ['seed_cyanobacteria'],
        status: 'running',
        startedYear: 2033,
      });
      expect(emitted).toEqual([{ planetId: 'mars', phaseId: 'mars-bio-1' }]);
    });

    it('appends action on running phase without changing status or emitting', () => {
      const def = makePhaseDef({ id: 'mars-bio-1', actions: ['seed_cyanobacteria', 'add_perchlorate_reducers'] });
      const phase = makePhaseState({ status: 'running', actionsTaken: ['seed_cyanobacteria'] });
      const bioPhases = { mars: makePlanetBioState([phase]) };

      const emitted: BioPhaseEvent[] = [];
      setup({ mars: [def] }, { bioPhases });
      eventBus.bioPhaseStarted$.subscribe((e) => emitted.push(e));

      service.applyAction('mars', 0, 'add_perchlorate_reducers');

      expect(gameState.updateBioPhase).toHaveBeenCalledWith('mars', 0, {
        actionsTaken: ['seed_cyanobacteria', 'add_perchlorate_reducers'],
      });
      expect(emitted.length).toBe(0);
    });

    it('rejects an unknown actionId without mutation', () => {
      const def = makePhaseDef({ id: 'mars-bio-1', actions: ['seed_cyanobacteria'] });
      const phase = makePhaseState({ status: 'available' });
      const bioPhases = { mars: makePlanetBioState([phase]) };

      setup({ mars: [def] }, { bioPhases });
      service.applyAction('mars', 0, 'unknown_action');

      expect(gameState.updateBioPhase).not.toHaveBeenCalled();
    });

    it('rejects a duplicate actionId without mutation', () => {
      const def = makePhaseDef({ id: 'mars-bio-1', actions: ['seed_cyanobacteria'] });
      const phase = makePhaseState({ status: 'running', actionsTaken: ['seed_cyanobacteria'] });
      const bioPhases = { mars: makePlanetBioState([phase]) };

      setup({ mars: [def] }, { bioPhases });
      service.applyAction('mars', 0, 'seed_cyanobacteria');

      expect(gameState.updateBioPhase).not.toHaveBeenCalled();
    });

    it('does not mutate a locked phase', () => {
      const def = makePhaseDef({ id: 'mars-bio-1', actions: ['seed_cyanobacteria'] });
      const phase = makePhaseState({ status: 'locked' });
      const bioPhases = { mars: makePlanetBioState([phase]) };

      setup({ mars: [def] }, { bioPhases });
      service.applyAction('mars', 0, 'seed_cyanobacteria');

      expect(gameState.updateBioPhase).not.toHaveBeenCalled();
    });

    it('does not mutate a complete phase', () => {
      const def = makePhaseDef({ id: 'mars-bio-1', actions: ['seed_cyanobacteria'] });
      const phase = makePhaseState({ status: 'complete' });
      const bioPhases = { mars: makePlanetBioState([phase]) };

      setup({ mars: [def] }, { bioPhases });
      service.applyAction('mars', 0, 'seed_cyanobacteria');

      expect(gameState.updateBioPhase).not.toHaveBeenCalled();
    });
  });

  // -------------------------------------------------------------------------
  // sendRequest
  // -------------------------------------------------------------------------

  describe('sendRequest()', () => {
    it('delegates to gameState.addBioRequest with correct args', () => {
      setup({});
      service.sendRequest('mars', 'req_seed_delivery');
      expect(gameState.addBioRequest).toHaveBeenCalledWith('mars', 'req_seed_delivery');
    });
  });

});
