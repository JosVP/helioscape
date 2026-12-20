import type { ColonyResource } from '@app/core/models/colonization-economy.model';
import type { MilestoneConditionStatus } from '@app/core/models/colonization-milestone-query.model';

/** Whole percentages, without turning an unfinished value into completion. */
export function formatColonizationPercent(percent: number): string {
  if (percent > 0 && percent < 1) return 'less than 1%';
  return `${Math.floor(percent)}%`;
}
export const COLONY_RESOURCE_LABELS: Readonly<Record<ColonyResource, string>> = Object.freeze({
  food: 'Food', minerals: 'Minerals', components: 'Components',
});
export function formatMilestoneCondition(read: MilestoneConditionStatus): string {
  const condition = read.condition;
  switch (condition.kind) {
    case 'population': return `Population target: ${condition.minimum.toLocaleString()}`;
    case 'colonization_unlocked': return 'Colonization unlocked';
    case 'venus_profile': return condition.state === 'spun'
      ? 'Venus spun or day/night mirrors operational' : 'Venus unspun without day/night mirrors';
    case 'production_coverage': return `${COLONY_RESOURCE_LABELS[condition.resource]} coverage: ${
      formatColonizationPercent(condition.minimumRatio * 100)}`;
    case 'environment_diversity': return `Inhabited environments: ${condition.minimumDistinct} of ${
      condition.environments.join(', ')}`;
    case 'ordinary_development': return `${condition.environment} settlement: ${
      condition.minimumTier.replaceAll('_', ' ')}`;
    case 'non_cloud_development': return `${condition.environment} settlement: ${
      condition.minimumTier.replaceAll('_', ' ')}, or Terminator residents: ${
      condition.terminatorMinimumPopulation.toLocaleString()}`;
  }
}

export function formatMilestoneCurrent(read: MilestoneConditionStatus): string {
  const current = read.current;
  if (current === null) return 'Unavailable';
  if (typeof current === 'boolean') return current ? 'Yes' : 'No';
  if (typeof current === 'number') return read.condition.kind === 'production_coverage'
    ? formatColonizationPercent(current * 100) : Math.floor(current).toLocaleString();
  return current.replaceAll('_', ' ');
}