import type { MarineEnvironmentState, SettlementState } from '@app/core/models';
import { clamp } from '@app/shared/utils/math.utils';

export function getMarineEnvironmentState(city: SettlementState, gameYear: number,
  oceanCoveragePercent: number): MarineEnvironmentState {
  const age = Math.max(0, gameYear - (city.transitionState?.completedYear ?? city.foundedYear));
  const identity = stableSum(city.id) % 17;
  const depthMetres = 120 + identity * 6 + Math.min(80, age * 0.5);
  const protectionPercent = clamp(65 + oceanCoveragePercent * 0.5 +
    city.completedDevelopmentInvestments * 6, 0, 100);
  return { depthMetres, protectionPercent };
}

export function getTerminatorLongitude(city: SettlementState, gameYear: number,
  solarDayEarthDays: number): number {
  const dayYears = Math.max(1, solarDayEarthDays / 365.25);
  const start = stableSum(city.id) % 360;
  return ((start + (gameYear - city.foundedYear) / dayYears * 360) % 360 + 540) % 360 - 180;
}

export function getTransitionProgress(city: SettlementState, gameYear: number): number | null {
  const transition = city.transitionState;
  if (!transition || transition.status === 'planned') return null;
  if (transition.status === 'completed') return 1;
  const start = transition.committedYear ?? gameYear;
  const end = transition.completionYear ?? start;
  return end <= start ? 1 : clamp((gameYear - start) / (end - start), 0, 1);
}

function stableSum(value: string): number {
  return [...value].reduce((total, character) => total + character.charCodeAt(0), 0);
}
