import { array, boolean, nullable, number, oneOf, record, resources, shape, strings, text } from './save-validation';

const planet = oneOf('mars', 'venus');
const type = oneOf('surface', 'cloud', 'marine', 'terminator');
const stage = oneOf('pioneer', 'established', 'developed', 'highly_developed');
const preset = oneOf('basic', 'standard', 'accelerated');
const transition = shape({
  capabilityId: text, path: oneOf('terrestrial', 'marine', 'remain_aloft', 'terminator'),
  status: oneOf('planned', 'committed', 'completed'), destinationRegionId: nullable(text),
  committedYear: nullable(number), completionYear: nullable(number), completedYear: nullable(number), cost: resources,
});
const settlement = shape({
  id: text, name: text, planetId: planet, regionId: nullable(text), plannedRegionId: nullable(text),
  type, foundedYear: number, population: number, growthAnchorPopulation: number,
  growthAnchorYear: number, developmentStage: stage, completedDevelopmentInvestments: number,
  investedMercuryResources: resources, isCapital: boolean,
  cloudSettlementState: nullable(oneOf('natural_buoyancy', 'decision_required', 'active_lift',
    'descent_planned', 'submergence_planned', 'grounded', 'submerged', 'lost')),
  transitionState: nullable(transition),
});
const commitmentBase = {
  id: text, planetId: planet, settlementId: text, settlersCommitted: number,
  investmentPresetId: preset, mercuryCost: resources, startedYear: number, completionYear: number,
};
const founding = shape({ ...commitmentBase, kind: oneOf('founding'), settlementName: text,
  settlementType: type, regionId: nullable(text) });
const development = shape({ ...commitmentBase, kind: oneOf('development'), targetStage: stage });
const historyFact = shape({ settlementId: text, year: number });
const planetState = shape({
  planetId: planet, isUnlocked: boolean, unlockedByPolicyId: nullable(text),
  unlockedSettlementTypes: array(type), availableSettlers: number, earthSettlerReserve: number,
  earthSettlerQueue: number, earthSettlerTransits: array(shape({ id: text, settlers: number,
    launchedYear: number, arrivalYear: number, propulsionMode: oneOf('chemical', 'fusion') })),
  settlements: record(settlement), commitments: array((value) => founding(value) || development(value)),
  lastSimulatedYear: number, lastSettlerGrantYear: number, lastProjectionPhaseId: nullable(text),
  completedTransitionIds: strings, cloudSettlementProjects: record(shape({ id: text, name: text,
    settlersCommitted: number, investmentPresetId: preset, investedMercuryResources: resources,
    requiredComponentIds: strings, completedComponentIds: strings, startedYear: number })),
  historicalFacts: shape({ firstMillion: nullable(historyFact), centennials: record(number),
    firstSurfaceDescent: nullable(historyFact), formerCapitalSettlementIds: strings,
    capitalOvertaking: nullable(shape({ capitalSettlementId: text, overtakingSettlementId: text, year: number })) }),
});

export const colonization = shape({ mars: planetState, venus: planetState });