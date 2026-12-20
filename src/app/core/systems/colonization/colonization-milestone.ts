import type { CivilizationProfiles } from '../../models/colonization-contract-config.model';
import type { ColonizationMilestoneResult, ColonizationMilestoneQuery, MilestoneConditionStatus } from '../../models/colonization-milestone-query.model';
import type { CivilizationCondition, CivilizationEnvironment } from '../../models/colonization-milestone.model';
import { hasContractKeys, isContractArray, isContractObject, isPopulationCount } from '../../models/colonization-contract-validation';
import { isPlanetEconomyQuery } from '../../models/colonization-economy-query.validation';
import { isRequiredCivilizationProfiles } from '../../models/colonization-contract-definitions.validation';
import { isNullableMilestoneAchievement } from '../../models/colonization-milestone.validation';
import { getPlanetEconomy } from './colonization-economy-snapshot';
import { getSettlementTier } from './colonization-tier';

/** Stateless preparation: no annual effect, paid permission, queue or inferred runtime profile. */
export function evaluateColonizationMilestone(input: unknown, profiles: CivilizationProfiles): ColonizationMilestoneResult {
  if (!isQuery(input) || !isRequiredCivilizationProfiles(profiles)) return { status: 'rejected', reason: 'invalid_input' };
  const { economy, terminators } = input;
  if (economy.planetId === 'venus' && input.venusSpin === 'unresolved') return { status: 'approval_required', reason: 'venus_spin' };
  const venusSpunProfile = input.venusSpin === 'spun' || input.venusMirrorsOperational;
  const profile = profiles[economy.planetId === 'mars' ? 'mars' : venusSpunProfile ? 'venus_spun' : 'venus_unspun'];
  const population = [...economy.settlements.map(row => row.settlement.population),
    ...(economy.cloudSettlements ?? []).map(city => city.population),
    ...economy.outposts.map(row => row.outpost.population), ...terminators.map(row => row.population)]
    .reduce((sum, value) => sum + BigInt(value), 0n);
  if (population > BigInt(Number.MAX_SAFE_INTEGER)) return { status: 'rejected', reason: 'invalid_input' };
  const count = Number(population);
  // Outpost residents count historically, but isolated imports never gate ordinary local coverage.
  // isQuery has already validated the complete supplied outpost facts and identities.
  const snapshot = getPlanetEconomy({ ...economy, outposts: [] });
  if (snapshot.status === 'rejected') return { status: 'rejected', reason: 'invalid_input' };
  const environments = new Set<CivilizationEnvironment>(economy.settlements.filter(row => row.settlement.population > 0)
    .map(row => row.settlement.kind === 'cloud' ? 'cloud' : row.settlement.environment));
  if (economy.cloudSettlements?.some(city => city.population > 0)) environments.add('cloud');
  if (terminators.some(row => row.population > 0)) environments.add('terminator');
  const check = (condition: CivilizationCondition): MilestoneConditionStatus => {
    switch (condition.kind) {
      case 'colonization_unlocked': return result(condition, input.isUnlocked, input.isUnlocked);
      case 'venus_profile': return result(condition, venusSpunProfile === (condition.state === 'spun'),
        input.venusSpin === 'unspun' && input.venusMirrorsOperational ? 'mirrors operational' : input.venusSpin);
      case 'production_coverage': {
        const current = snapshot.status === 'ready' ? snapshot.snapshot.productionCoverage[condition.resource] : null;
        if (snapshot.status !== 'ready') return { condition, current, status: 'approval_required' };
        return result(condition, current !== null && current >= condition.minimumRatio, current);
      }
      case 'environment_diversity': {
        const current = condition.environments.filter(environment => environments.has(environment)).length;
        return result(condition, current >= condition.minimumDistinct, current);
      }
      case 'ordinary_development':
      case 'non_cloud_development': {
        if (condition.kind === 'non_cloud_development'
          && terminators.some(city => city.population >= condition.terminatorMinimumPopulation)) {
          return result(condition, true, 'terminator');
        }
        const ranks = ['pioneer', 'established', 'developed', 'highly_developed'];
        let gated = false;
        for (const row of economy.settlements) {
          if (row.settlement.kind !== 'ordinary' || row.settlement.environment !== condition.environment || row.settlement.population <= 0) continue;
          const tier = getSettlementTier({ settlement: row.settlement, regionSize: row.regionSize,
            habitabilityStars: row.characteristics.habitabilityStars,
            populationTuning: economy.populationTuning, economyTuning: economy.economyTuning });
          if (tier.status !== 'ready') { gated = true; continue; }
          if (ranks.indexOf(tier.tier) >= ranks.indexOf(condition.minimumTier)) return result(condition, true, tier.tier);
        }
        return { condition, current: null, status: gated ? 'approval_required' : 'unmet' };
      }
    }
  };
  const conditions: MilestoneConditionStatus[] = [result({ kind: 'population', minimum: profile.populationTarget },
    count > 0 && count >= profile.populationTarget, count), ...profile.conditions.map(check)];
  return Object.freeze({ status: 'evaluated', profileId: profile.id, population: count, populationTarget: profile.populationTarget,
    conditions: Object.freeze(conditions.map(entry => Object.freeze(entry))),
    isEligible: conditions.every(entry => entry.status === 'met'),
    achievement: input.achievement === null ? null : Object.freeze({ ...input.achievement }) });
}

function result(condition: MilestoneConditionStatus['condition'], met: boolean,
  current: MilestoneConditionStatus['current']): MilestoneConditionStatus {
  return { condition, current, status: met ? 'met' : 'unmet' };
}

function isQuery(input: unknown): input is ColonizationMilestoneQuery {
  if (!isContractObject(input) || !hasContractKeys(input, ['economy', 'isUnlocked', 'venusSpin',
    'venusMirrorsOperational', 'terminators', 'achievement'])
    || !isPlanetEconomyQuery(input['economy']) || typeof input['isUnlocked'] !== 'boolean'
    || typeof input['venusMirrorsOperational'] !== 'boolean'
    || typeof input['venusSpin'] !== 'string' || !['spun', 'unspun', 'unresolved'].includes(input['venusSpin'])
    || !isNullableMilestoneAchievement(input['achievement']) || !isContractArray(input['terminators'])) return false;
  const economy = input['economy'];
  const ids = new Set([...economy.settlements.map(row => row.settlement.id),
    ...(economy.cloudSettlements ?? []).map(city => city.id),
    ...economy.outposts.map(row => row.outpost.id)]);
  return input['terminators'].every((row: unknown) => {
    if (economy.planetId !== 'venus' || !isContractObject(row) || !hasContractKeys(row, ['id', 'population'])
      || typeof row['id'] !== 'string' || row['id'].trim() === '' || !isPopulationCount(row['population']) || ids.has(row['id'])) return false;
    ids.add(row['id']); return true;
  }) && (input['achievement'] === null || (input['achievement'].profileId === 'mars') === (economy.planetId === 'mars'));
}