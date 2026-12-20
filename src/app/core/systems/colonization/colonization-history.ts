import type {
  ColonizationHistoricalFacts, ColonizationHistoryKind, ColonizationHistoryMilestoneEvent,
  ColonizationPlanetDefinition, ColonizationSharedData, PlanetColonizationState,
  RegionalOrCloudSettlementRecord,
} from '@app/core/models';
import { renderHistoryText } from './colonization-history-text';
import { DEFAULT_PROJECTION_CONTEXT, type ActiveProjectionContext } from './colonization-projection';
import { getColonizationSettlementType } from './colonization-settlement-read';

export interface ColonizationHistoryAdvanceResult {
  readonly state: PlanetColonizationState;
  readonly events: readonly ColonizationHistoryMilestoneEvent[];
}

export function createEmptyColonizationHistoricalFacts(): ColonizationHistoricalFacts {
  return { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
    formerCapitalSettlementIds: [], capitalOvertaking: null };
}

export function advanceColonizationHistory(previous: PlanetColonizationState,
  next: PlanetColonizationState, targetYear: number, definition: ColonizationPlanetDefinition,
  tuning: ColonizationSharedData, phaseId: string | null,
  context: ActiveProjectionContext = DEFAULT_PROJECTION_CONTEXT): ColonizationHistoryAdvanceResult {
  void phaseId;
  void context;
  let facts = next.historicalFacts;
  const events: ColonizationHistoryMilestoneEvent[] = [];
  if (!facts.firstMillion) {
    const candidate = firstMillionCandidate(previous, next, targetYear, tuning);
    if (candidate) {
      facts = { ...facts, firstMillion: { settlementId: candidate.settlement.id,
        year: candidate.year } };
      pushEvent(events, 'first_million', candidate.settlement, candidate.year,
        next, definition);
    }
  }
  const centennials = { ...facts.centennials };
  for (const settlement of orderedSettlements(next)) {
    const year = settlement.foundedYear + tuning.identity.centennialYears;
    if (year <= targetYear && centennials[settlement.id] === undefined) {
      centennials[settlement.id] = year;
      pushEvent(events, 'centennial', settlement, year, next, definition);
    }
  }
  facts = { ...facts, centennials };
  if (!facts.firstSurfaceDescent) {
    const descent = firstSurfaceDescent(previous, next);
    if (descent) {
      const year = next.venusTransitions[descent.id]?.completedYear ?? targetYear;
      facts = { ...facts, firstSurfaceDescent: { settlementId: descent.id, year } };
      pushEvent(events, 'first_surface_descent', descent, year, next, definition);
    }
  }
  if (!facts.capitalOvertaking) {
    const capital = next.settlements[next.capitalSettlementId ?? ''];
    const crossing = capital ? findCapitalOvertaking(previous, next, capital, targetYear) : null;
    if (capital && crossing) {
      facts = { ...facts, capitalOvertaking: { capitalSettlementId: capital.id,
        overtakingSettlementId: crossing.settlement.id, year: crossing.year } };
      pushEvent(events, 'capital_overtaken', crossing.settlement, crossing.year, next, definition);
    }
  }
  return { state: { ...next, historicalFacts: facts }, events: events.sort((left, right) =>
    left.year - right.year || left.transitionId.localeCompare(right.transitionId)) };
}

interface MillionCandidate {
  readonly settlement: RegionalOrCloudSettlementRecord;
  readonly year: number;
}

function firstMillionCandidate(previous: PlanetColonizationState,
  next: PlanetColonizationState, targetYear: number, tuning: ColonizationSharedData): MillionCandidate | null {
  const threshold = tuning.identity.firstMillionPopulation;
  const candidates = Object.values(next.settlements).filter((item) => item.population >= threshold)
    .map((settlement) => ({ settlement, year: findCrossingYear(previous.settlements[settlement.id],
      threshold, targetYear, previous.lastSimulatedYear) }));
  return candidates.sort((left, right) => left.year - right.year ||
    left.settlement.id.localeCompare(right.settlement.id))[0] ?? null;
}

function findCrossingYear(previous: RegionalOrCloudSettlementRecord | undefined, threshold: number,
  targetYear: number, previousYear: number): number {
  return previous && previous.population >= threshold ? previousYear : targetYear;
}

function firstSurfaceDescent(previous: PlanetColonizationState,
  next: PlanetColonizationState): RegionalOrCloudSettlementRecord | undefined {
  return orderedSettlements(next).filter((item) =>
    getColonizationSettlementType(item) === 'surface' &&
    next.venusTransitions[item.id]?.path === 'terrestrial' &&
    next.venusTransitions[item.id]?.status === 'completed' &&
    previous.venusTransitions[item.id]?.status !== 'completed')
    .sort((left, right) =>
      (next.venusTransitions[left.id]?.completedYear ?? Number.MAX_SAFE_INTEGER) -
      (next.venusTransitions[right.id]?.completedYear ?? Number.MAX_SAFE_INTEGER) ||
      left.id.localeCompare(right.id))[0];
}

function findCapitalOvertaking(previous: PlanetColonizationState, next: PlanetColonizationState,
  capital: RegionalOrCloudSettlementRecord, targetYear: number): MillionCandidate | null {
  const candidates = Object.values(next.settlements)
    .filter((item) => item.id !== next.capitalSettlementId);
  const larger = candidates.filter((settlement) => settlement.population > capital.population)
    .sort((left, right) => right.population - left.population ||
      left.id.localeCompare(right.id))[0];
  return larger ? { settlement: larger, year: targetYear } : null;
}

function orderedSettlements(state: PlanetColonizationState): RegionalOrCloudSettlementRecord[] {
  return Object.values(state.settlements).sort((left, right) =>
    left.foundedYear - right.foundedYear || left.id.localeCompare(right.id));
}

function pushEvent(events: ColonizationHistoryMilestoneEvent[], kind: Exclude<ColonizationHistoryKind,
  'settlement_founded'>, settlement: RegionalOrCloudSettlementRecord, year: number,
  state: PlanetColonizationState, definition: ColonizationPlanetDefinition): void {
  const template = definition.identity.historyTemplates.find((item) => item.kind === kind);
  if (!template?.notificationTitleTemplate) return;
  const capital = state.settlements[state.capitalSettlementId ?? ''];
  const values = { settlementName: settlement.name, capitalName: capital?.name ?? '', year };
  events.push({ kind: 'colonization_history', historyKind: kind,
    transitionId: `history:${state.planetId}:${kind}:${kind === 'centennial' ? settlement.id : 'first'}`,
    planetId: state.planetId, settlementId: settlement.id, settlementName: settlement.name,
    year, templateId: template.id,
    notificationTitle: renderHistoryText(template.notificationTitleTemplate, values),
    cultureEventId: template.cultureEventId ?? null });
}
