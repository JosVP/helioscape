import type {
  ColonizationHistoricalFacts, ColonizationHistoryKind, ColonizationHistoryMilestoneEvent,
  ColonizationPlanetDefinition, ColonizationSharedData, PlanetColonizationState,
  SettlementState,
} from '@app/core/models';
import { getSettlementPopulationAtYear } from './colonization-growth';
import { renderHistoryText } from './colonization-history-text';
import { DEFAULT_PROJECTION_CONTEXT, findRegionProjection,
  type ActiveProjectionContext } from './colonization-projection';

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
  let facts = next.historicalFacts;
  const events: ColonizationHistoryMilestoneEvent[] = [];
  if (!facts.firstMillion) {
    const candidate = firstMillionCandidate(previous, next, targetYear, definition, tuning, phaseId,
      context);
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
      const year = descent.transitionState?.completedYear ?? targetYear;
      facts = { ...facts, firstSurfaceDescent: { settlementId: descent.id, year } };
      pushEvent(events, 'first_surface_descent', descent, year, next, definition);
    }
  }
  if (!facts.capitalOvertaking) {
    const capital = Object.values(next.settlements).find((item) => item.isCapital);
    const crossing = capital ? findCapitalOvertaking(previous, next, capital, targetYear,
      definition, tuning, phaseId, context) : null;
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
  readonly settlement: SettlementState;
  readonly year: number;
}

function firstMillionCandidate(previous: PlanetColonizationState,
  next: PlanetColonizationState, targetYear: number, definition: ColonizationPlanetDefinition,
  tuning: ColonizationSharedData, phaseId: string | null,
  context: ActiveProjectionContext): MillionCandidate | null {
  const threshold = tuning.identity.firstMillionPopulation;
  const candidates = Object.values(next.settlements).filter((item) => item.population >= threshold)
    .map((settlement) => ({ settlement, year: findCrossingYear(previous.settlements[settlement.id],
      settlement, threshold, targetYear, definition, tuning, phaseId, context) }));
  return candidates.sort((left, right) => left.year - right.year ||
    left.settlement.id.localeCompare(right.settlement.id))[0] ?? null;
}

function findCrossingYear(previous: SettlementState | undefined, next: SettlementState,
  threshold: number, targetYear: number, definition: ColonizationPlanetDefinition,
  tuning: ColonizationSharedData, phaseId: string | null,
  context: ActiveProjectionContext): number {
  if (next.growthAnchorPopulation >= threshold) return next.growthAnchorYear;
  const source = previous?.population !== undefined && previous.population < threshold ? previous : next;
  const region = definition.regions.find((item) => item.id === source.regionId);
  const projection = region ? findRegionProjection(region.projections, phaseId,
    context.activeVariant, context.activeChoiceIds) : undefined;
  const start = Math.max(source.growthAnchorYear, source.foundedYear);
  for (let year = start; year <= targetYear; year += 1) {
    if (getSettlementPopulationAtYear(source, year, projection, tuning) >= threshold) return year;
  }
  return targetYear;
}

function firstSurfaceDescent(previous: PlanetColonizationState,
  next: PlanetColonizationState): SettlementState | undefined {
  return orderedSettlements(next).filter((item) => item.type === 'surface' &&
    item.transitionState?.path === 'terrestrial' && item.transitionState.status === 'completed' &&
    previous.settlements[item.id]?.transitionState?.status !== 'completed')
    .sort((left, right) => (left.transitionState?.completedYear ?? Number.MAX_SAFE_INTEGER) -
      (right.transitionState?.completedYear ?? Number.MAX_SAFE_INTEGER) || left.id.localeCompare(right.id))[0];
}

function findCapitalOvertaking(previous: PlanetColonizationState, next: PlanetColonizationState,
  capital: SettlementState, targetYear: number, definition: ColonizationPlanetDefinition,
  tuning: ColonizationSharedData, phaseId: string | null,
  context: ActiveProjectionContext): MillionCandidate | null {
  const candidates = Object.values(next.settlements).filter((item) => !item.isCapital);
  const startYear = Math.min(targetYear, previous.lastSimulatedYear);
  for (let year = startYear; year <= targetYear; year += 1) {
    const capitalPopulation = populationAtYear(previous.settlements[capital.id], capital, year,
      definition, tuning, phaseId, context);
    const larger = candidates.filter((settlement) => populationAtYear(
      previous.settlements[settlement.id], settlement, year, definition, tuning, phaseId, context)
      > capitalPopulation).sort((left, right) => {
        const populationDelta = populationAtYear(previous.settlements[right.id], right, year,
          definition, tuning, phaseId, context) - populationAtYear(previous.settlements[left.id],
          left, year, definition, tuning, phaseId, context);
        return populationDelta || left.id.localeCompare(right.id);
      })[0];
    if (larger) return { settlement: larger, year };
  }
  return null;
}

function populationAtYear(previous: SettlementState | undefined, next: SettlementState,
  year: number, definition: ColonizationPlanetDefinition, tuning: ColonizationSharedData,
  phaseId: string | null, context: ActiveProjectionContext): number {
  if (year < next.foundedYear) return 0;
  const source = previous && year < next.growthAnchorYear ? previous : next;
  const region = definition.regions.find((item) => item.id === source.regionId);
  const projection = region ? findRegionProjection(region.projections, phaseId,
    context.activeVariant, context.activeChoiceIds) : undefined;
  return getSettlementPopulationAtYear(source, year, projection, tuning);
}

function orderedSettlements(state: PlanetColonizationState): SettlementState[] {
  return Object.values(state.settlements).sort((left, right) =>
    left.foundedYear - right.foundedYear || left.id.localeCompare(right.id));
}

function pushEvent(events: ColonizationHistoryMilestoneEvent[], kind: Exclude<ColonizationHistoryKind,
  'settlement_founded' | 'capital_relocated'>, settlement: SettlementState, year: number,
  state: PlanetColonizationState, definition: ColonizationPlanetDefinition): void {
  const template = definition.identity.historyTemplates.find((item) => item.kind === kind);
  if (!template?.notificationTitleTemplate) return;
  const capital = Object.values(state.settlements).find((item) => item.isCapital);
  const values = { settlementName: settlement.name, capitalName: capital?.name ?? '', year };
  events.push({ kind: 'colonization_history', historyKind: kind,
    transitionId: `history:${state.planetId}:${kind}:${kind === 'centennial' ? settlement.id : 'first'}`,
    planetId: state.planetId, settlementId: settlement.id, settlementName: settlement.name,
    year, templateId: template.id,
    notificationTitle: renderHistoryText(template.notificationTitleTemplate, values),
    cultureEventId: template.cultureEventId ?? null });
}
