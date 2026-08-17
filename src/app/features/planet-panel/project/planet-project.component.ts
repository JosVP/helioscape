import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import type { PlanetProjectData, TerraformingPhase, TerraformingPlanetId } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';

interface PlanetProjectView extends PlanetProjectData {
  readonly etaYear: number;
}

@Component({
  selector: 'app-planet-project',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe],
  templateUrl: './planet-project.component.html',
  styleUrl: './planet-project.component.scss',
})
export class PlanetProjectComponent {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);

  readonly planetId = input.required<string>();
  readonly opened = output<void>();
  readonly canManage = computed(() => ['mars', 'venus'].includes(this.planetId()));
  readonly project = computed(() => this.buildProject());

  open(): void {
    if (this.canManage()) this.opened.emit();
  }

  private buildProject(): PlanetProjectView | null {
    const venusDecisionWait = this.getVenusDecisionWaitProject();
    if (venusDecisionWait) return venusDecisionWait;
    const fallback = this.getFallback();
    const activePhase = this.getActivePhase();
    const state = this.gameState.terraforming()[this.planetId()];
    if (activePhase && state) {
      const elapsed = Math.max(0, this.gameState.gameYear() - state.phaseStartYear);
      const progressPercent = state.effectivePhaseDuration > 0
        ? Math.min(100, Math.round(elapsed / state.effectivePhaseDuration * 100))
        : 100;
      return {
        name: activePhase.name,
        description: activePhase.narratorDescription,
        progressPercent,
        remainingYears: Math.max(0, state.effectivePhaseDuration - elapsed),
        energyGw: fallback?.energyGw ?? 0,
        etaYear: state.phaseStartYear + state.effectivePhaseDuration,
      };
    }
    return fallback
      ? { ...fallback, etaYear: this.gameState.gameYear() + fallback.remainingYears }
      : null;
  }

  private getVenusDecisionWaitProject(): PlanetProjectView | null {
    const state = this.gameState.terraforming()['venus'];
    if (this.planetId() !== 'venus' || state?.currentPhaseId !== 'venus_opening_decision' ||
        state.venusOpeningDecision !== null) return null;
    return {
      name: 'Europa Decision Window',
      description: 'We wait for the Europa decision window before Venus terraforming begins.',
      progressPercent: 0,
      remainingYears: 0,
      energyGw: 0,
      etaYear: this.gameState.gameYear(),
    };
  }

  private getFallback(): PlanetProjectData | null {
    try {
      return this.data.getPlanet(this.planetId()).dossier?.currentProject ?? null;
    } catch {
      return null;
    }
  }

  private getActivePhase(): TerraformingPhase | null {
    const id = this.planetId();
    if (id !== 'mars' && id !== 'venus') return null;
    const phaseId = this.gameState.terraforming()[id]?.currentPhaseId;
    if (!phaseId) return null;
    try {
      return this.data.getTerraformingPlanet(id as TerraformingPlanetId)
        .phases.find((phase) => phase.id === phaseId) ?? null;
    } catch {
      return null;
    }
  }
}
