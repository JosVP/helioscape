import type { CultureEventEntry } from '@app/core/models/culture-event.model';
import type { ColonizationMilestoneHistory, CivilizationProfileId } from '@app/core/models/colonization-milestone.model';
import { isCivilizationProfileId, isColonizationMilestoneHistory } from '@app/core/models/colonization-milestone.validation';
import type { ColonizationMilestoneRead } from '@app/core/models/colonization-milestone-query.model';
import { isFiniteQuantity } from '@app/core/models/colonization-contract-validation';
import { enqueueCultureOccurrence } from './culture-queue.reducer';

export interface PreparedMilestoneProposal {
  readonly status: 'proposed' | 'unchanged';
  readonly history: ColonizationMilestoneHistory;
  readonly queue: CultureEventEntry[];
}

/** Atomic structural proposal ONLY; no live root insertion or funding/annual authorization. */
export function proposeCivilizationOccurrence(history: ColonizationMilestoneHistory, queue: CultureEventEntry[],
  read: ColonizationMilestoneRead, year: number, eventId: string): PreparedMilestoneProposal | null {
  return propose(history, queue, 'civilizationAchievement', read.profileId, read.isEligible, year, eventId);
}

export function proposeTerraformingOccurrence(history: ColonizationMilestoneHistory, queue: CultureEventEntry[],
  profileId: CivilizationProfileId, isComplete: boolean, year: number, eventId: string): PreparedMilestoneProposal | null {
  return propose(history, queue, 'terraformingCompletionAchievement', profileId, isComplete, year, eventId);
}

function propose(history: ColonizationMilestoneHistory, queue: CultureEventEntry[],
  kind: keyof ColonizationMilestoneHistory, profileId: CivilizationProfileId, eligible: boolean,
  year: number, eventId: string): PreparedMilestoneProposal | null {
  if (!isColonizationMilestoneHistory(history) || !isCivilizationProfileId(profileId)
    || !isFiniteQuantity(year) || eventId.trim() === '') return null;
  const copy = structuredClone(history);
  if (history[kind] !== null || !eligible) return { status: 'unchanged', history: copy, queue: structuredClone(queue) };
  const planetId = profileId === 'mars' ? 'mars' : 'venus';
  const entry: CultureEventEntry = { eventId, occurrenceId: `${eventId}:${planetId}:${kind}`,
    context: { kind: 'planet', planetId }, queuedAtYear: year, priority: false, wasInterrupted: false };
  return { status: 'proposed', history: { ...copy, [kind]: { year, profileId } },
    queue: enqueueCultureOccurrence(structuredClone(queue), [], entry) };
}