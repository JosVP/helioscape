import { Injectable, inject } from '@angular/core';
import type { TechNode, TechEffect, ForkChoice } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { SimulationCommandBoundaryService } from './simulation-command-boundary.service';
import { TechEffectService } from './tech-effect.service';
import { canUnlockTech } from './tech-unlock.rules';

/** Stateless tech unlock, fork resolution, and effect orchestration. */
@Injectable({ providedIn: 'root' })
export class TechTreeService {
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);
  private readonly eventBus = inject(EventBusService);
  private readonly commandBoundary = inject(SimulationCommandBoundaryService);
  private readonly effects = inject(TechEffectService);

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  /**
   * Returns true if the given tech node can currently be unlocked on this planet.
   *
   * Checks (in order):
   * 1. Node exists in data.
   * 2. No pending fork (must resolve fork before unlocking anything).
   * 3. Not already completed (idempotent guard).
   * 4. All standard prerequisites satisfied, respecting prerequisiteMode.
   * 5. All spilloverPrerequisites satisfied (always 'all', independent of prerequisiteMode).
   * 6. spilloverGate satisfied if present (naturalistCount >= gate.count).
   */
  canUnlock(planetId: string, nodeId: string): boolean {
    const node = this.data.getTechNode(nodeId);
    return canUnlockTech(node, {
      completedTechs: this.gameState.completedTechs(),
      hasPendingFork: this.gameState.pendingFork() !== null,
      naturalistCount: this.gameState.naturalistCount(),
      flags: this.gameState.earthFlags?.() ?? {},
    });
  }

  /**
   * Attempts to unlock a tech node.
   *
   * - If canUnlock returns false, does nothing.
   * - If the node contains a 'present_fork' effect, presents the fork to the
   *   player and returns without adding the tech to completedTechs. The tech is
   *   added to completedTechs when completeForkChoice() is called.
   * - Otherwise, adds the tech to completedTechs, processes all effects, and
   *   emits techUnlocked$.
   */
  unlockTech(planetId: string, nodeId: string, processingYear?: number): void {
    if (!this.commandBoundary.synchronize()) return;
    const year = processingYear ?? this.gameState.gameYear();
    if (!this.canUnlock(planetId, nodeId)) return;

    const node = this.data.getTechNode(nodeId);
    if (!node) return;

    // Check for a fork effect before completing the tech.
    const forkEffect = node.effects.find(
      (e): e is Extract<TechEffect, { type: 'present_fork' }> => e.type === 'present_fork'
    );

    if (forkEffect) {
      // Present the fork; do NOT add to completedTechs yet.
      // completeForkChoice() will call gameState.unlockTech() once resolved.
      this._presentFork(planetId, nodeId, forkEffect);
      return;
    }

    // Mark as completed first so recursive unlock_tech effects can see it.
    this.gameState.unlockTech(nodeId);

    // Process non-fork effects.
    for (const effect of node.effects) {
      this._applyEffect(effect, planetId, year);
    }

    this.eventBus.techUnlocked$.next({ planetId, nodeId });
  }

  /**
   * Resolves a pending fork choice.
   *
   * Consumes the exact pending fork before effects; counts its decision tag once.
   */
  completeForkChoice(planetId: string, techId: string, choiceId: string): void {
    if (!this.commandBoundary.synchronize()) return;
    const pending = this.gameState.pendingFork();
    if (!pending || pending.planetId !== planetId || pending.techId !== techId) return;
    const node = this.data.getTechNode(techId);
    if (!node) return;

    const forkEffect = node.effects.find(
      (e): e is Extract<TechEffect, { type: 'present_fork' }> => e.type === 'present_fork'
    );
    if (!forkEffect || forkEffect.forkId !== pending.forkId) return;

    const choice = forkEffect.choices.find((c): c is ForkChoice => c.id === choiceId);
    if (!choice) return;

    // Consume before dispatch so repeated/reentrant choices cannot replay effects.
    this.gameState.unlockTech(techId);
    this.gameState.completeFork(techId, choiceId);

    // Apply the choice's tag (naturalist / architect).
    if (choice.tag === 'naturalist') {
      this.gameState.incrementNaturalist();
    } else if (choice.tag === 'architect') {
      this.gameState.incrementArchitect();
    }

    // NOTE: A matching authored tag describes the same decision, not a second one.
    // Preserve all other authored effects, including different decision tags.
    for (const effect of choice.effects) {
      if (effect.type === 'tag_decision' && effect.tag === choice.tag) continue;
      this._applyEffect(effect, planetId);
    }

    this.eventBus.techUnlocked$.next({ planetId, nodeId: techId });
  }

  /**
   * Returns all tech nodes for this planet that currently pass canUnlock().
   * Call inside a computed() in components/services that need reactive behaviour.
   */
  getAvailableTechs(planetId: string): TechNode[] {
    return this.data
      .getTechNodesForPlanet(planetId)
      .filter((node) => this.canUnlock(planetId, node.id));
  }

  /**
   * Returns all tech nodes for this planet that are in completedTechs.
   * Call inside a computed() in components/services that need reactive behaviour.
   */
  getCompletedTechs(planetId: string): TechNode[] {
    const done = new Set(this.gameState.completedTechs());
    return this.data.getTechNodesForPlanet(planetId).filter((node) => done.has(node.id));
  }

  /**
   * Applies a batch of TechEffects on behalf of another system service
   * (e.g. ResearchService processing onCompleteEffects).
   */
  applyEffects(effects: TechEffect[], planetId: string, processingYear?: number): void {
    if (!this.commandBoundary.synchronize()) return;
    const year = processingYear ?? this.gameState.gameYear();
    for (const effect of effects) {
      this._applyEffect(effect, planetId, year);
    }
  }

  /**
   * Called by ResearchService when a TechNode track completes.
   *
   * Bypasses `canUnlock()` — the track-start already validated prereqs and RP
   * capacity. Applies effects (including fork presentation) exactly as if the
   * player had clicked an instant-unlock button, but now gated by the track timer.
   * Not for direct player use.
   */
  completeNodeResearch(planetId: string, nodeId: string, processingYear = this.gameState.gameYear()): void {
    // gameState.completeResearch() already added to completedTechs; call
    // unlockTech() only for its side-effects (fork check + emit).
    // Temporarily bypass the canUnlock guard: the node is already in completedTechs
    // so we apply effects directly.
    const node = this.data.getTechNode(nodeId);
    if (!node) return;

    const forkEffect = node.effects.find(
      (e): e is Extract<TechEffect, { type: 'present_fork' }> => e.type === 'present_fork'
    );
    if (forkEffect) {
      this._presentFork(planetId, nodeId, forkEffect);
      return;
    }

    for (const effect of node.effects) {
      this._applyEffect(effect, planetId, processingYear);
    }
    this.eventBus.techUnlocked$.next({ planetId, nodeId });
  }

  /** Stores and announces a pending fork. */
  private _presentFork(
    planetId: string,
    techId: string,
    forkEffect: Extract<TechEffect, { type: 'present_fork' }>
  ): void {
    this.gameState.setPendingFork({
      techId,
      planetId,
      forkId: forkEffect.forkId,
    });
    this.eventBus.forkPresented$.next({ planetId, techId });
  }

  /** Dispatches an effect through its owning system. */
  private _applyEffect(effect: TechEffect, planetId: string,
    processingYear = this.gameState.gameYear()): void {
    this.effects.apply(effect, planetId, (targetPlanet, nodeId) =>
      this.unlockTech(targetPlanet, nodeId, processingYear), processingYear);
  }
}
