import type {
  TerminatorCityRecord, VenusSettlementTransitionState,
} from '@app/core/models';
import { clamp } from '@app/shared/utils/math.utils';

export function getTerminatorLongitude(city: TerminatorCityRecord, gameYear: number,
  solarDayEarthDays: number): number {
  const dayYears = Math.max(1, solarDayEarthDays / 365.25);
  const start = stableSum(city.id) % 360;
  return ((start + (gameYear - city.commissionedYear) / dayYears * 360) % 360 + 540) % 360 - 180;
}

export function getTransitionProgress(transition: VenusSettlementTransitionState | undefined,
  gameYear: number): number | null {
  if (!transition || transition.status === 'planned') return null;
  if (transition.status === 'completed') return 1;
  const start = transition.committedYear ?? gameYear;
  const end = transition.completionYear ?? start;
  return end <= start ? 1 : clamp((gameYear - start) / (end - start), 0, 1);
}

function stableSum(value: string): number {
  return [...value].reduce((total, character) => total + character.charCodeAt(0), 0);
}
