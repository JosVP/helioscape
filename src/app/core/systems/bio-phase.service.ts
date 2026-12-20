import { Injectable, inject } from '@angular/core';
import type {
  CompositionSlot,
  Organism,
  OrganismTier,
  PhysicalConditionTargets,
  PlanetBioState,
} from '@app/core/models';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SimulationCommandBoundaryService } from './simulation-command-boundary.service';
import { BioPhaseComposerService } from './bio-phase/bio-phase-composer.service';
import { BioPhaseProgressionService } from './bio-phase/bio-phase-progression.service';
import { SimulationYearCoordinatorService } from './simulation-year-coordinator.service';
import { SimulationYearOrder } from './simulation-year-processor';

@Injectable({ providedIn: 'root' })
export class BioPhaseService {
  private readonly gameState = inject(GameStateService);
  private readonly eventBus = inject(EventBusService);
  private readonly composer = inject(BioPhaseComposerService);
  private readonly progression = inject(BioPhaseProgressionService);
  private readonly commandBoundary = inject(SimulationCommandBoundaryService);
  private readonly coordinator = inject(SimulationYearCoordinatorService);

  constructor() {
    this.coordinator.registerYearProcessor({
      id: 'bio-progression',
      order: SimulationYearOrder.BioProgression,
      processYear: (year) => this.processYear(year),
    });
  }

  processYear(year: number): void {
    this.progression.processYear(year);
    this.composer.tickComposers(year);
  }

  initNewGame(): void {
    const initial: Record<string, PlanetBioState> = {};
    for (const planetId of this.progression.getPlanetIds()) {
      initial[planetId] = this.progression.createInitialPlanetState(planetId);
    }
    this.gameState.setBioPhases(initial);
    this.composer.seedInitialComposerState(this.progression.getPlanetIds());
  }

  applyAction(planetId: string, phaseIndex: number, actionId: string): void {
    if (!this.commandBoundary.synchronize()) return;
    const planetState = this.gameState.bioPhases()[planetId];
    const phase = planetState?.phases[phaseIndex];
    const def = this.progression.getDefinitions(planetId)[phaseIndex];
    if (!planetState || !phase || !def) return;
    if (phase.status !== 'available' && phase.status !== 'running') return;
    if (!def.actions.includes(actionId) || phase.actionsTaken.includes(actionId)) return;

    const isFirstAction = phase.status === 'available';
    this.gameState.updateBioPhase(planetId, phaseIndex, {
      actionsTaken: [...phase.actionsTaken, actionId],
      ...(isFirstAction ? { status: 'running', startedYear: this.gameState.gameYear() } : {}),
    });
    if (isFirstAction) this.eventBus.bioPhaseStarted$.next({ planetId, phaseId: def.id });
  }

  sendRequest(planetId: string, requestId: string): void {
    if (!this.commandBoundary.synchronize()) return;
    this.gameState.addBioRequest(planetId, requestId);
  }

  isComposerAvailable(planetId: string): boolean {
    return this.composer.isComposerAvailable(planetId);
  }

  computeStability(
    slots: CompositionSlot[],
    conditions: PhysicalConditionTargets | null,
  ): { value: number; reasons: string[] } {
    return this.composer.computeStability(slots, conditions);
  }

  getAvailableOrganisms(planetId: string, tier: OrganismTier): Organism[] {
    return this.composer.getAvailableOrganisms(planetId, tier);
  }

  assignOrganism(planetId: string, slotId: string, organismId: string): void {
    if (!this.commandBoundary.synchronize()) return;
    this.composer.assignOrganism(planetId, slotId, organismId);
  }

  commitComposition(planetId: string): void {
    if (!this.commandBoundary.synchronize()) return;
    this.composer.commitComposition(planetId);
  }
}
