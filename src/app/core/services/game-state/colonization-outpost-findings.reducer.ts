import type {
  ColonizationState, CultureEventEntry, CultureEventHistoryEntry, ResearchOutpostPlanetId,
  ResearchOutpostRecord,
} from '@app/core/models';
import type { DataService } from '../data.service';
import {
  getResearchOutpostWorldStates, updateResearchOutpostWorldState,
} from '../../models/colonization-outpost-world';

export interface ResolveOutpostFindingsInput {
  readonly state: ColonizationState;
  readonly year: number;
  readonly data: DataService;
  readonly queuedEvents: readonly CultureEventEntry[];
  readonly eventHistory: readonly CultureEventHistoryEntry[];
  readonly europaHarvestStartedYear: number | null;
}

export interface ResolveOutpostFindingsResult {
  readonly state: ColonizationState;
  readonly entries: readonly CultureEventEntry[];
}

export function resolveResearchOutpostFindings(
  input: ResolveOutpostFindingsInput,
): ResolveOutpostFindingsResult {
  const pending: Array<{
    readonly planetId: ResearchOutpostPlanetId;
    readonly outpostId: string;
    readonly outpost: ResearchOutpostRecord;
    readonly findingId: string;
    readonly eventId: string;
    readonly dueYear: number;
  }> = [];
  let state = input.state;

  for (const world of getResearchOutpostWorldStates(state)) {
    let updatedOutposts = world.researchOutposts;
    for (const outpost of Object.values(world.researchOutposts)) {
      let updatedFindings = outpost.findings;
      for (const finding of outpost.findings) {
        if (finding.completedYear !== null || finding.dueYear > input.year) continue;
        const eventId = finding.cultureEventId === 'ce_europa_outpost_life'
          && input.europaHarvestStartedYear !== null && input.europaHarvestStartedYear <= finding.dueYear
          ? 'ce_europa_contamination_uncertain' : finding.cultureEventId;
        const event = input.data.getCultureEvent(eventId);
        if (!event) throw new Error(`Missing research outpost culture event "${eventId}"`);
        const occurrenceId = getFindingOccurrenceId(outpost.id, finding.id);
        if (![...input.queuedEvents, ...input.eventHistory]
          .some(entry => entry.occurrenceId === occurrenceId)) {
          pending.push({
            planetId: world.planetId, outpostId: outpost.id, outpost, findingId: finding.id,
            eventId, dueYear: finding.dueYear,
          });
        }
        updatedFindings = updatedFindings.map(item => item.id === finding.id
          ? { ...item, completedYear: finding.dueYear } : item);
      }
      if (updatedFindings !== outpost.findings) {
        updatedOutposts = { ...updatedOutposts,
          [outpost.id]: { ...outpost, findings: updatedFindings } };
      }
    }
    if (updatedOutposts !== world.researchOutposts) {
      state = updateResearchOutpostWorldState(state, world.planetId, {
        ...world, researchOutposts: updatedOutposts,
      });
    }
  }

  pending.sort((left, right) => left.dueYear - right.dueYear
    || left.planetId.localeCompare(right.planetId)
    || left.outpostId.localeCompare(right.outpostId)
    || left.findingId.localeCompare(right.findingId));
  const entries: CultureEventEntry[] = pending.map(item => {
    const event = input.data.getCultureEvent(item.eventId);
    if (!event) throw new Error(`Missing research outpost culture event "${item.eventId}"`);
    return {
      eventId: item.eventId,
      occurrenceId: getFindingOccurrenceId(item.outpostId, item.findingId),
      context: {
        kind: 'settlement' as const,
        planetId: item.planetId,
        settlementId: item.outpostId,
        settlementName: item.outpost.name,
      },
      queuedAtYear: item.dueYear,
      priority: event.priority,
      wasInterrupted: false,
    };
  });
  for (const acknowledged of input.eventHistory) {
    if (acknowledged.eventId !== 'ce_europa_contamination_uncertain' || !acknowledged.resolved) continue;
    if (acknowledged.acknowledgedYear === undefined) {
      throw new Error('Europa contamination acknowledgement year is missing');
    }
    if (acknowledged.acknowledgedYear + 5 > input.year) continue;
    const occurrenceId = `${acknowledged.occurrenceId}:confirmation`;
    if ([...input.queuedEvents, ...input.eventHistory].some(entry => entry.occurrenceId === occurrenceId)) continue;
    const eventId = 'ce_europa_contamination_confirmed';
    const event = input.data.getCultureEvent(eventId);
    if (!event) throw new Error(`Missing research outpost culture event "${eventId}"`);
    entries.push({ eventId, occurrenceId, context: acknowledged.context,
      queuedAtYear: acknowledged.acknowledgedYear + 5, priority: event.priority, wasInterrupted: false });
  }
  return { state, entries };
}

function getFindingOccurrenceId(outpostId: string, findingId: string): string {
  return `research-outpost:${outpostId}:${findingId}`;
}
