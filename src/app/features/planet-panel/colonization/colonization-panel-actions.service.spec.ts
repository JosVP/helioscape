import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { GameStateService } from '@app/core/services/game-state.service';
import { configureColonizationTest, mountColonizationPanel } from './colonization-panel.spec-helpers';

describe('shared colonization action orchestration', () => {
  it('shows funded target transport and omits direct population actions', () => {
    configureColonizationTest('mars');
    const gameState = TestBed.inject(GameStateService);
    const beforePool = gameState.colonization().earthSettlerPool;
    const beforeResources = gameState.mercuryResources();
    const fixture = mountColonizationPanel('mars');
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('app-settler-transport')).not.toBeNull();
    expect(host.querySelector('app-colonization-action-form')).toBeNull();
    expect(host.querySelector('.colonization-panel__action')).toBeNull();
    expect(gameState.colonization().earthSettlerPool).toBe(beforePool);
    expect(gameState.colonization().mars.commitments).toEqual([]);
    expect(gameState.mercuryResources()).toBe(beforeResources);
  });
});
