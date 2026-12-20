import type { Signal, WritableSignal } from '@angular/core';
import { vi } from 'vitest';
import type { PlanetTerraformingState, PendingPhaseEvent } from '@app/core/models';

export function makeTerraformingMutators(tfSig: WritableSignal<Record<string, PlanetTerraformingState>>,
  gameYear: Signal<number>) {
  return {
    initPlanetTerraforming: vi.fn((id: string, state: PlanetTerraformingState) => {
      tfSig.update((tf) => ({ ...tf, [id]: state }));
    }),
    setTerraformingPhase: vi.fn(
      (id: string, phaseId: string, startYear: number, duration: number,
        phaseStartConditions?: PlanetTerraformingState['phaseStartConditions']) => {
        tfSig.update((tf) => {
          const p = tf[id];
          if (!p) return tf;
          return { ...tf, [id]: {
            ...p,
            currentPhaseId: phaseId,
            phaseStartYear: startYear,
            effectivePhaseDuration: duration,
            phaseStartConditions,
          } };
        });
      },
    ),
    addTerraformingChoiceNew: vi.fn((id: string, choiceId: string) => {
      tfSig.update((tf) => {
        const p = tf[id];
        if (!p || p.activeChoiceIds.includes(choiceId)) return tf;
        return { ...tf, [id]: { ...p, activeChoiceIds: [...p.activeChoiceIds, choiceId] } };
      });
    }),
    addTerraformingBoostNew: vi.fn(),
    addAlwaysAvailableOption: vi.fn(),
    queueTerraformingActionDelivery: vi.fn(),
    removeTerraformingActionDelivery: vi.fn(),
    setVenusOpeningDecision: vi.fn((decision: 'wild' | 'europa_impact') => {
      tfSig.update((tf) => {
        const p = tf['venus'];
        if (!p) return tf;
        return { ...tf, venus: { ...p, venusOpeningDecision: decision } };
      });
    }),
    setTerraformingSlider: vi.fn(),
    setPendingPhaseEvent: vi.fn((id: string, event: PendingPhaseEvent | null) => {
      tfSig.update((tf) => {
        const p = tf[id];
        if (!p) return tf;
        return { ...tf, [id]: { ...p, pendingPhaseEvent: event } };
      });
    }),
    resolvePhaseEventNew: vi.fn((id: string, responseId: string) => {
      tfSig.update((tf) => {
        const p = tf[id];
        if (!p?.pendingPhaseEvent) return tf;
        return { ...tf, [id]: { ...p, pendingPhaseEvent: { ...p.pendingPhaseEvent, resolvedResponseId: responseId } } };
      });
    }),
    setCrossPlanetFlag: vi.fn((id: string, flag: string) => {
      tfSig.update((tf) => {
        const p = tf[id];
        if (!p || p.crossPlanetFlagsSet.includes(flag)) return tf;
        return { ...tf, [id]: { ...p, crossPlanetFlagsSet: [...p.crossPlanetFlagsSet, flag] } };
      });
    }),
    markTerraformingPhaseComplete: vi.fn((id: string, phaseId: string,
      completedYear = gameYear()) => {
      tfSig.update((tf) => {
        const p = tf[id];
        if (!p || p.completedPhaseIds.includes(phaseId)) return tf;
        return { ...tf, [id]: { ...p, completedPhaseIds: [...p.completedPhaseIds, phaseId],
          completedPhaseYears: { ...p.completedPhaseYears, [phaseId]: completedYear } } };
      });
    }),
    addFiredPhaseEventId: vi.fn((id: string, eventId: string) => {
      tfSig.update((tf) => {
        const p = tf[id];
        if (!p || p.firedPhaseEventIds.includes(eventId)) return tf;
        return { ...tf, [id]: { ...p, firedPhaseEventIds: [...p.firedPhaseEventIds, eventId] } };
      });
    }),
    setTerraformingStateFlag: vi.fn(),
    updateTerraformingEffectiveDuration: vi.fn((id: string, duration: number) => {
      tfSig.update((tf) => {
        const p = tf[id];
        if (!p) return tf;
        return { ...tf, [id]: { ...p, effectivePhaseDuration: Math.max(1, duration) } };
      });
    }),
  };
}