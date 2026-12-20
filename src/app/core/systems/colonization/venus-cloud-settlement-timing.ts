import type { EarthSettlerRouteConfig, MercuryComponentDelivery, MercuryQueueEntry } from '@app/core/models';
import { getMercuryWorkMonthCounts } from '@app/core/models/mercury-work-progress';
import { addSimulationMonths, type SimulationMonthDate } from '../simulation-month-date';
import { getEarthSettlerLaunchCountdownYears } from './earth-settler-transit-schedule';

export function getCloudSettlementFabricationYears(buildTimeYears: number, durationMultiplier: number): number {
  return Math.max(1, Math.round(buildTimeYears * durationMultiplier));
}

export function getRemainingFabricationMonths(
  queue: readonly MercuryQueueEntry[],
  workRate = 1,
): number {
  return queue.reduce((months, entry) =>
    months + getMercuryWorkMonthCounts(entry.progressYears, entry.totalYears, workRate).remainingMonths, 0);
}

export function estimateCloudSettlementCompletionYear(
  current: SimulationMonthDate,
  queue: readonly MercuryQueueEntry[],
  componentDurationsYears: readonly number[],
  transitYears: number,
  workRate = 1,
): number {
  const projectMonths = componentDurationsYears.reduce((months, years) =>
    months + Math.ceil(getMercuryWorkMonthCounts(0, years).totalMonths / workRate), 0);
  const completion = addSimulationMonths(current,
    getRemainingFabricationMonths(queue, workRate) + projectMonths + getTransitMonths(transitYears));
  return completion.year;
}

/** Fabrication is serial; launched components travel concurrently outside the queue. */
export function getCloudSettlementProjectCompletionYear(
  projectId: string,
  current: SimulationMonthDate,
  queue: readonly MercuryQueueEntry[],
  deliveries: readonly MercuryComponentDelivery[],
  transitYears: number,
  workRate = 1,
): number | null {
  const lastIndex = queue.map((entry) => entry.projectId).lastIndexOf(projectId);
  let completion = lastIndex < 0 ? null : addSimulationMonths(current,
    getRemainingFabricationMonths(queue.slice(0, lastIndex + 1), workRate) + getTransitMonths(transitYears));
  for (const delivery of deliveries) {
    if (delivery.projectId !== projectId || delivery.targetPlanet !== 'venus') continue;
    const arrival = { year: delivery.arrivalYear, month: delivery.arrivalMonth };
    if (!completion || isLaterDate(arrival, completion)) completion = arrival;
  }
  return completion?.year ?? null;
}

export function getCloudPassengerArrivalEstimate(componentArrivalYear: number,
  route: EarthSettlerRouteConfig, fusionReady: boolean): number | null {
  if (fusionReady) return positiveYearEstimate(componentArrivalYear, route.fusionTransitYears);
  try {
    const launchDelay = getEarthSettlerLaunchCountdownYears('venus', componentArrivalYear);
    return positiveYearEstimate(componentArrivalYear + launchDelay, route.chemicalTransitYears);
  } catch {
    return null;
  }
}

function getTransitMonths(transitYears: number): number {
  if (!Number.isFinite(transitYears) || transitYears < 0) {
    throw new RangeError('Invalid Mercury transit duration');
  }
  return Math.max(1, Math.ceil(transitYears * 12));
}

function isLaterDate(left: SimulationMonthDate, right: SimulationMonthDate): boolean {
  return left.year > right.year || (left.year === right.year && left.month > right.month);
}

function positiveYearEstimate(startYear: number, transitYears: number): number | null {
  if (!Number.isFinite(startYear) || !Number.isFinite(transitYears) || transitYears <= 0) return null;
  const estimate = Math.ceil(startYear + transitYears);
  return Number.isSafeInteger(estimate) && estimate >= 0 ? estimate : null;
}