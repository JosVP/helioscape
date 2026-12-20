import { Injectable, inject } from '@angular/core';
import type { BioPhaseDef, PlanetBioState, TerraformingPhase, TerraformingPlanetId } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { BIO_PLANETS, MAX_SPEEDUP, SPEEDUP_PER_ACTION, getBioPhaseDefinitions } from './bio-phase-definitions';

@Injectable({ providedIn: 'root' })
export class BioPhaseProgressionService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);

  processYear(year: number): void {
    const bioPhases = this.gameState.bioPhases();
    if (Object.keys(bioPhases).length === 0) return;

    for (const planetId of Object.keys(bioPhases)) {
      if (!this.isTerraformingPhaseActive(planetId)) continue;
      this.checkAvailability(planetId);
      this.tickRunningPhases(planetId, year);
    }
  }

  createInitialPlanetState(planetId: string): PlanetBioState {
    const defs = getBioPhaseDefinitions(this.data, planetId);
    return {
      currentPhaseIndex: 0,
      phases: defs.map((def, index) => ({
        status: index === 0 ? 'available' : 'locked',
        actionsTaken: [],
        progressYears: 0,
        durationYears: def.nominalDurationYears,
        startedYear: 0,
        completedYear: 0,
      })),
      odnBuilt: false,
      bioreactorBatchesActive: 0,
      precipitationEnginesBuilt: 0,
      atmosphericCatalystShipsBuilt: 0,
      requestsSent: [],
      discoveredOrganisms: [],
    };
  }

  getPlanetIds(): readonly string[] {
    return BIO_PLANETS;
  }

  getDefinitions(planetId: string): BioPhaseDef[] {
    return getBioPhaseDefinitions(this.data, planetId);
  }

  private checkAvailability(planetId: string): void {
    const planetState = this.gameState.bioPhases()[planetId];
    if (!planetState) return;

    const defs = this.getDefinitions(planetId);
    planetState.phases.forEach((phase, index) => {
      if (phase.status !== 'locked' || !this.requirementsMet(planetId, index)) return;
      this.gameState.updateBioPhase(planetId, index, { status: 'available' });
      const def = defs[index];
      if (def) this.eventBus.bioPhaseAvailable$.next({ planetId, phaseId: def.id });
    });
  }

  private tickRunningPhases(planetId: string, year: number): void {
    const phases = this.gameState.bioPhases()[planetId]?.phases ?? [];
    const defs = this.getDefinitions(planetId);

    phases.forEach((phase, index) => {
      if (phase.status !== 'running') return;
      const newProgress = phase.progressYears + 1;
      this.gameState.updateBioPhase(planetId, index, { progressYears: newProgress });

      const speedup = Math.min((phase.actionsTaken.length - 1) * SPEEDUP_PER_ACTION, MAX_SPEEDUP);
      const effectiveDuration = phase.durationYears * (1 - speedup);
      const previousTarget = defs[index - 1]?.vegetationCoverageTargetPercent ?? 0;
      const target = defs[index]?.vegetationCoverageTargetPercent ?? previousTarget;
      const fraction = Math.min(1, newProgress / Math.max(1, effectiveDuration));
      this.gameState.updatePlanetEnvironment(planetId, {
        vegetationCoveragePercent: previousTarget + (target - previousTarget) * fraction,
      });
      if (defs[index] && newProgress >= effectiveDuration) {
        this.completePhase(planetId, index, defs[index], year);
      }
    });
  }

  private requirementsMet(planetId: string, phaseIndex: number): boolean {
    const planetState = this.gameState.bioPhases()[planetId];
    const def = this.getDefinitions(planetId)[phaseIndex];
    if (!planetState || !def) return false;
    if (!this.previousPhaseReady(planetState, def, phaseIndex)) return false;
    if (def.requiresComponents.some((componentId) => !this.isComponentBuilt(componentId, planetState))) return false;
    return !def.requiresRequest || planetState.requestsSent.includes(def.requiresRequest);
  }

  private previousPhaseReady(planetState: PlanetBioState, def: BioPhaseDef, phaseIndex: number): boolean {
    if (phaseIndex === 0) return true;
    const previousPhase = planetState.phases[phaseIndex - 1];
    if (!previousPhase) return false;
    if (def.canStartAtPreviousPercent === undefined) return previousPhase.status === 'complete';
    if (previousPhase.status === 'complete') return true;
    return previousPhase.progressYears / previousPhase.durationYears >= def.canStartAtPreviousPercent;
  }

  private isComponentBuilt(componentId: string, state: PlanetBioState): boolean {
    switch (componentId) {
      case 'odn': return state.odnBuilt;
      case 'bioreactor': return state.bioreactorBatchesActive > 0;
      case 'precipitationEngine': return state.precipitationEnginesBuilt > 0;
      case 'atmosphericCatalystShip': return state.atmosphericCatalystShipsBuilt > 0;
      default:
        console.warn(`[BioPhaseService] unknown component requirement: "${componentId}"`);
        return false;
    }
  }

  private isTerraformingPhaseActive(planetId: string): boolean {
    const getTerraforming = (this.gameState as unknown as {
      terraforming?: () => Record<string, { currentPhaseId: string; activeChoiceIds: string[] }>;
    }).terraforming;
    if (!getTerraforming) return true;

    const tf = getTerraforming()[planetId];
    if (!tf) return false;

    try {
      const planetData = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId);
      const phaseData: TerraformingPhase | null =
        (planetData.openingDecision?.id === tf.currentPhaseId
          ? planetData.openingDecision
          : planetData.phases.find((phase) => phase.id === tf.currentPhaseId)) ?? null;
      if (!phaseData) return false;
      return !phaseData.requiresChoice || phaseData.choices.some((choice) => tf.activeChoiceIds.includes(choice.id));
    } catch {
      return false;
    }
  }

  private completePhase(planetId: string, phaseIndex: number, def: BioPhaseDef, year: number): void {
    this.gameState.updateBioPhase(planetId, phaseIndex, {
      status: 'complete',
      completedYear: year,
    });
    if (def.spilloverTech) this.gameState.unlockTech(def.spilloverTech);
    this.eventBus.bioPhaseCompleted$.next({ planetId, phaseId: def.id });
  }
}
