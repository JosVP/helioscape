/**
 * culture-event.model.ts
 * Type definitions for culture events in Helioscape.
 * Culture events are narrative moments with branching choices.
 */

import type { TechEffect } from './tech-tree.model';
import type { ResearchOutpostPlanetId } from './colonization-outpost-world.model';
import type { PlanetId } from './planet.model';

export type CultureEventContext = { readonly kind: 'global' }
  | { readonly kind: 'planet'; readonly planetId: PlanetId }
  | { readonly kind: 'settlement'; readonly planetId: ResearchOutpostPlanetId;
      readonly settlementId: string; readonly settlementName: string };

/** Template identity is immutable; occurrence identity and historical context are durable. */
export interface CultureEventRequest {
  readonly eventId: string;
  readonly occurrenceId: string;
  readonly context: CultureEventContext;
  readonly priority?: boolean;
  readonly queuedAtYear?: number;
}

export function globalCultureEventRequest(eventId: string, priority = false): CultureEventRequest {
  return { eventId, occurrenceId: eventId, context: { kind: 'global' }, priority };
}

/** Required live-card identity; never persisted or inferred from a choice/template. */
export interface CultureEventAction {
  readonly occurrenceId: string;
  readonly timelineRevision: number;
}

export type ReadonlyCultureValue<T> = T extends object
  ? { readonly [K in keyof T]: ReadonlyCultureValue<T[K]> } : T;

export type CultureEventChoiceEffect =
  | TechEffect
  | { type: 'set_venus_spin'; value: 'wild' | 'europa_impact' };

/**
 * CultureEvent — static data loaded from culture_events.json
 */
export type CultureEvent = ReadonlyCultureValue<CultureEventDefinition>;

interface CultureEventDefinition {
  id: string;
  title: string;
  narratorText: string; // 1-3 paragraphs, \n\n between paragraphs
  portrait: string; // SVG asset path
  choices: CultureEventChoice[];
  tags: ('naturalist' | 'architect')[];
  trigger: CultureEventTrigger;
  presentation?: 'modal' | 'notification';
  priority: boolean; // true = displaces current event
  pauseGame?: boolean; // true = pause loop when showing; resume on close
  triggerDelay?: 'queue_interval';
}

/**
 * CultureEventChoice — a single choice option within a culture event
 */
export interface CultureEventChoice {
  readonly id: string;
  readonly label: string;
  readonly tag: 'naturalist' | 'architect' | '';
  readonly effects: readonly ReadonlyCultureValue<CultureEventChoiceEffect>[];
}

/**
 * StateTriggerCondition — declarative condition for data-driven trigger checks.
 *
 * NOTE: Block 22-4 introduces this schema so events can encode richer state
 * gates in JSON. Runtime evaluation is implemented separately (Block 24).
 */
export type StateTriggerCondition =
  | { kind: 'planet_phase'; planetId: string; minPhase: number }
  | { kind: 'phase_id_complete'; planetId: string; phaseId: string }
  | { kind: 'choice_active'; planetId: string; choiceId: string }
  | { kind: 'cross_flag'; flag: string }
  | { kind: 'kardashev_min'; level: number }
  | { kind: 'year_min'; year: number };

/**
 * StateTrigger — all listed conditions must be true (AND).
 */
export interface StateTrigger {
  type: 'state';
  conditions: StateTriggerCondition[];
}

/**
 * CultureEventTrigger — discriminated union defining when an event is triggered
 */
export type CultureEventTrigger =
  | StateTrigger
  | { type: 'scripted' }
  | { type: 'colonization_milestone'; planet: string; milestoneId: string }
  | { type: 'tech_completed'; techId: string }
  | { type: 'milestone_reached'; milestoneId: string }
  | { type: 'year_reached'; year: number }
  | { type: 'planet_unlocked'; planet: string }
  | {
      type: 'terraforming_choice_applied';
      planet: string;
      choiceId?: string;
      choiceIds?: string[];
    }
  | { type: 'terraforming_phase_complete'; planet: string; phase: number }
  | { type: 'dyson_percent_reached'; percent: number }
  | { type: 'bio_phase_complete'; planet: string; phase: string }
  | { type: 'bio_phase_collapsed'; planet: string };

/**
 * CultureEventEntry — queue item representing a pending event (serialised in save)
 */
export interface CultureEventEntry {
  eventId: string;
  occurrenceId: string;
  context: CultureEventContext;
  queuedAtYear: number;
  priority: boolean;
  wasInterrupted: boolean;
}

/**
 * CultureEventHistoryEntry — record of a displayed event (for save state)
 */
export interface CultureEventHistoryEntry {
  eventId: string;
  occurrenceId: string;
  context: CultureEventContext;
  year: number;
  resolved: boolean;
  /** Acknowledgement year for the Europa contamination investigation. */
  acknowledgedYear?: number;
}
