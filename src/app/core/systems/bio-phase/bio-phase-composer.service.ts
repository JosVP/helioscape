import { Injectable, inject } from '@angular/core';
import type {
  CompositionSlot,
  Organism,
  OrganismTier,
  PhysicalConditionTargets,
  PlanetBioComposerState,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { createInitialComposerState, findAssignedOrganism, getBioPhaseDefinitions } from './bio-phase-definitions';

@Injectable({ providedIn: 'root' })
export class BioPhaseComposerService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);

  seedInitialComposerState(planetIds: readonly string[]): void {
    const setBioComposer = (this.gameState as unknown as {
      setBioComposer?: (state: Record<string, PlanetBioComposerState>) => void;
    }).setBioComposer;

    if (typeof setBioComposer !== 'function') {
      return;
    }

    const initialComposer: Record<string, PlanetBioComposerState> = {};
    for (const planetId of planetIds) {
      const composer = createInitialComposerState(this.data.getBioComposerConfig(planetId), planetId);
      if (composer) {
        initialComposer[planetId] = composer;
      }
    }
    setBioComposer(initialComposer);
  }

  isComposerAvailable(planetId: string): boolean {
    const config = this.data.getBioComposerConfig(planetId);
    if (!config) return false;

    const bioState = this.gameState.bioPhases()[planetId];
    if (!bioState) return false;

    const defs = getBioPhaseDefinitions(this.data, planetId);
    const prereqIndex = defs.findIndex((def) => def.id === config.prerequisitePhaseId);
    return prereqIndex === -1 || bioState.phases[prereqIndex]?.status === 'complete';
  }

  computeStability(
    slots: CompositionSlot[],
    conditions: PhysicalConditionTargets | null,
  ): { value: number; reasons: string[] } {
    if (!conditions) return { value: 0, reasons: ['Conditions unknown'] };

    const reasons: string[] = [];
    let total = 0;
    const organisms = this.data.getAllOrganisms();

    for (const slot of slots) {
      const organism = findAssignedOrganism(organisms, slot.assignedOrganismId);
      if (!organism) {
        if (slot.required) reasons.push(`Required ${slot.tier} slot is empty`);
        continue;
      }

      const { viable, reasons: organismReasons } = this.evaluateOrganismViability(organism, conditions);
      reasons.push(...organismReasons);
      if (viable) total += organism.stabilityContribution;
    }

    return { value: Math.min(1, total), reasons };
  }

  getAvailableOrganisms(planetId: string, tier: OrganismTier): Organism[] {
    const completedPhaseIds = this.gameState.bioPhases()[planetId]?.phases
      .map((phase, index) => ({ phase, def: getBioPhaseDefinitions(this.data, planetId)[index] }))
      .filter(({ phase }) => phase.status === 'complete')
      .map(({ def }) => def?.id ?? '')
      .filter(Boolean) ?? [];
    const completedTechs = this.gameState.completedTechs();

    return this.data.getAllOrganisms().filter((organism) => {
      if (organism.tier !== tier) return false;
      const unlock = organism.unlockCondition;
      if (unlock.kind === 'always') return true;
      if (unlock.kind === 'phase_id_complete') return unlock.phaseId ? completedPhaseIds.includes(unlock.phaseId) : false;
      if (unlock.kind === 'tech_completed') return unlock.techId ? completedTechs.includes(unlock.techId) : false;
      return false;
    });
  }

  assignOrganism(planetId: string, slotId: string, organismId: string): void {
    const assignOrganismToSlot = (this.gameState as unknown as {
      assignOrganismToSlot?: (p: string, s: string, o: string) => void;
    }).assignOrganismToSlot;
    assignOrganismToSlot?.(planetId, slotId, organismId);
  }

  commitComposition(planetId: string): void {
    const composer = ((this.gameState as unknown as {
      bioComposer?: () => Record<string, PlanetBioComposerState>;
    }).bioComposer)?.()[planetId];
    if (!composer || composer.committed) return;

    const commitBioComposition = (this.gameState as unknown as {
      commitBioComposition?: (p: string, y: number) => void;
    }).commitBioComposition;
    commitBioComposition?.(planetId, this.gameState.gameYear());
  }

  tickComposers(year: number): void {
    const getBioComposer = (this.gameState as unknown as {
      bioComposer?: () => Record<string, PlanetBioComposerState>;
    }).bioComposer;
    if (!getBioComposer) return;

    for (const [planetId, composer] of Object.entries(getBioComposer())) {
      if (!composer || !composer.committed || composer.progressFraction >= 1) continue;

      const fraction = Math.min(1, (year - composer.progressStartYear) / composer.progressDurationYears);
      const config = this.data.getBioComposerConfig(planetId);
      const firedIds = [...composer.firedMilestoneIds];

      if (config) {
        for (const milestone of config.progressionMilestones) {
          if (!firedIds.includes(milestone.cultureEventId) && fraction >= milestone.fraction) {
            this.eventBus.cultureEventTriggered$.next(milestone.cultureEventId);
            firedIds.push(milestone.cultureEventId);
          }
        }
      }

      const updateBioComposerProgress = (this.gameState as unknown as {
        updateBioComposerProgress?: (p: string, f: number, ids: string[]) => void;
      }).updateBioComposerProgress;
      updateBioComposerProgress?.(planetId, fraction, firedIds);
    }
  }

  private evaluateOrganismViability(
    organism: Organism,
    conditions: PhysicalConditionTargets,
  ): { viable: boolean; reasons: string[] } {
    const reasons: string[] = [];
    const tolerances = organism.tolerances;
    let viable = true;

    if (conditions.temperatureCelsius < tolerances.temperatureCelsiusMin) {
      reasons.push(`${organism.name}: below temperature minimum (${tolerances.temperatureCelsiusMin}°C)`);
      viable = false;
    } else if (conditions.temperatureCelsius > tolerances.temperatureCelsiusMax) {
      reasons.push(`${organism.name}: above temperature maximum (${tolerances.temperatureCelsiusMax}°C)`);
      viable = false;
    }

    if (conditions.pressureAtm < tolerances.pressureAtmMin) {
      reasons.push(`${organism.name}: pressure too low (need >=${tolerances.pressureAtmMin} atm)`);
      viable = false;
    }
    if (conditions.o2Percent < tolerances.o2PercentMin) {
      reasons.push(`${organism.name}: O2 too low (need >=${tolerances.o2PercentMin}%)`);
      viable = false;
    }
    if (tolerances.moistureRequired && conditions.oceanCoveragePercent < 1) {
      reasons.push(`${organism.name}: requires surface moisture`);
      viable = false;
    }

    return { viable, reasons };
  }
}
